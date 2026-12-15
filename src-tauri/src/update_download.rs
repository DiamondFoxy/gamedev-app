use sha2::{Digest, Sha256};
use std::{
    fs::{self, File},
    io::Write,
    time::Duration,
};
use tauri::Manager;

const RELEASES: &str = "https://github.com/DiamondFoxy/gamesprout-releases/releases/download/";

#[tauri::command]
pub async fn fetch_release_metadata() -> Result<Option<serde_json::Value>, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(4))
        .build().map_err(|_| "Could not initialize the update check.")?;
    let mut response = client
        .get("https://github.com/DiamondFoxy/gamesprout-releases/releases/latest/download/update.json")
        .send().await.map_err(|_| "The update metadata is unavailable.")?;
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    response = response.error_for_status().map_err(|_| "The update metadata is unavailable.")?;
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| "The update metadata was interrupted.")? {
        if bytes.len() + chunk.len() > 65_536 {
            return Err("The update metadata was unexpectedly large.".into());
        }
        bytes.extend_from_slice(&chunk);
    }
    serde_json::from_slice(&bytes).map(Some).map_err(|_| "Invalid update metadata.".into())
}

#[tauri::command]
pub fn release_download_kind() -> Option<&'static str> {
    match std::env::consts::OS {
        "android" => Some("apk"),
        "linux" if std::env::var_os("APPIMAGE").is_none() && std::path::Path::new("/usr/bin/apt").exists() => Some("deb"),
        _ => None,
    }
}

#[tauri::command]
pub async fn download_verified_release(app: tauri::AppHandle, version: String) -> Result<String, String> {
    let parts = version.split('.').collect::<Vec<_>>();
    if parts.len() != 3 || parts.iter().any(|part| part.is_empty() || part.len() > 6 || !part.bytes().all(|value| value.is_ascii_digit())) {
        return Err("Invalid release version.".into());
    }
    let current = &app.package_info().version;
    let requested = parts.iter().map(|part| part.parse::<u64>().unwrap_or_default()).collect::<Vec<_>>();
    if requested.as_slice() <= [current.major,current.minor,current.patch].as_slice() {
        return Err("You already have this version or a later one.".into());
    }
    let name = match (release_download_kind(), std::env::consts::ARCH) {
        (Some("apk"), _) => format!("app_{version}.apk"),
        (Some("deb"), "x86_64") => format!("app_{version}_amd64.deb"),
        (Some("deb"), "aarch64") => format!("app_{version}_arm64.deb"),
        _ => return Err("This device does not use the Debian or Android download flow.".into()),
    };
    let prefix = format!("{RELEASES}v{version}/");
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(180))
        .build().map_err(|_| "Could not initialize downloads.")?;
    let mut checks = client.get(format!("{prefix}SHA256SUMS.txt")).send().await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|_| "Could not download the published checksums.")?;
    let mut checksums = Vec::new();
    while let Some(chunk) = checks.chunk().await.map_err(|_| "Could not read the published checksums.")? {
        if checksums.len() + chunk.len() > 65_536 {return Err("The checksum list was unexpectedly large.".into());}
        checksums.extend_from_slice(&chunk);
    }
    let checksums = String::from_utf8(checksums).map_err(|_| "Invalid checksum list.")?;
    let checksum = checksums.lines().find_map(|line| {
        let (hash, file) = line.split_once("  ")?;
        (file == name && hash.len() == 64 && hash.bytes().all(|value| value.is_ascii_hexdigit())).then(|| hash.to_ascii_lowercase())
    }).ok_or("The installer has no published checksum.")?;
    let directory = app.path().download_dir().or_else(|_| app.path().app_cache_dir()).map_err(|_| "Could not locate a download folder.")?;
    fs::create_dir_all(&directory).map_err(|_| "Could not create the download folder.")?;
    let mut file = tempfile::NamedTempFile::new_in(&directory).map_err(|_| "Could not create the temporary download.")?;
    let mut response = client.get(format!("{prefix}{name}")).send().await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|_| "Could not download the installer.")?;
    let mut sha = Sha256::new();
    let mut received = 0usize;
    while let Some(chunk) = response.chunk().await.map_err(|_| "The installer download was interrupted.")? {
        received += chunk.len();
        if received > 256 * 1024 * 1024 {return Err("The installer was unexpectedly large.".into());}
        sha.update(&chunk);
        file.write_all(&chunk).map_err(|_| "Could not save the installer.")?;
    }
    if format!("{:x}",sha.finalize()) != checksum {return Err("The installer checksum did not match.".into());}
    file.as_file().sync_all().map_err(|_| "Could not save the verified installer.")?;
    let target = directory.join(name);
    file.persist(&target).map_err(|_| "Could not save the verified installer.")?;
    File::open(&target).map_err(|_| "Could not read the verified installer.")?;
    Ok(target.to_string_lossy().into_owned())
}
