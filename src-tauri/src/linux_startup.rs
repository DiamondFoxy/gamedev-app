//! Linux desktop start-up: settings WebKitGTK needs before the first window,
//! and a log file so a start that fails without a window can be diagnosed.
use std::io::Write;
use std::path::PathBuf;

/// Same folder Tauri uses for app data: ~/.local/share/com.gamedev.learning.
fn data_dir() -> Option<PathBuf> {
    let base = std::env::var_os("XDG_DATA_HOME")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
        .or_else(|| {
            std::env::var_os("HOME").map(|home| PathBuf::from(home).join(".local/share"))
        })?;
    Some(base.join("com.gamedev.learning"))
}

pub fn log_path() -> Option<PathBuf> {
    data_dir().map(|dir| dir.join("startup.log"))
}

/// Appends one line to startup.log, keeping the file small.
pub fn log(line: &str) {
    let Some(path) = log_path() else { return };
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    if std::fs::metadata(&path).is_ok_and(|meta| meta.len() > 256 * 1024) {
        let _ = std::fs::remove_file(&path);
    }
    if let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
    {
        let seconds = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|time| time.as_secs())
            .unwrap_or_default();
        let _ = writeln!(file, "[{seconds}] {line}");
    }
    eprintln!("[startup] {line}");
}

/// The environment variables to set before GTK and WebKit start, given a
/// lookup of the current environment.
pub fn webkit_settings(
    current: impl Fn(&str) -> Option<String>,
) -> Vec<(&'static str, &'static str)> {
    let mut settings = Vec::new();
    // WebKitGTK 2.42+ draws through DMA-BUF. On many Wayland desktops
    // (Ubuntu 24.04 with Mesa AMD/Intel drivers, NVIDIA, virtual machines)
    // that leaves the window blank, invisible or aborts at start
    // ("Could not create default EGL display", "Error 71 (Protocol error)").
    // GAMESPROUT_GPU_RENDERING=1 keeps WebKit's default for users who want it.
    if current("WEBKIT_DISABLE_DMABUF_RENDERER").is_none()
        && current("GAMESPROUT_GPU_RENDERING").as_deref() != Some("1")
    {
        settings.push(("WEBKIT_DISABLE_DMABUF_RENDERER", "1"));
    }
    settings
}

/// Runs in main() before anything else touches GTK.
pub fn prepare() {
    for (name, value) in webkit_settings(|name| std::env::var(name).ok()) {
        std::env::set_var(name, value);
    }
    let session = std::env::var("XDG_SESSION_TYPE").unwrap_or_default();
    let desktop = std::env::var("XDG_CURRENT_DESKTOP").unwrap_or_default();
    log(&format!(
        "starting GameSprout {} (session {session}, desktop {desktop}, dmabuf renderer {})",
        env!("CARGO_PKG_VERSION"),
        if std::env::var("WEBKIT_DISABLE_DMABUF_RENDERER").is_ok_and(|value| value != "0") {
            "off"
        } else {
            "on"
        },
    ));
    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        log(&format!("stopped: {info}"));
        default_hook(info);
    }));
}

#[cfg(test)]
mod tests {
    use super::webkit_settings;

    #[test]
    fn turns_off_the_dmabuf_renderer_by_default() {
        assert_eq!(
            webkit_settings(|_| None),
            vec![("WEBKIT_DISABLE_DMABUF_RENDERER", "1")]
        );
    }

    #[test]
    fn keeps_a_value_the_user_set() {
        let set = |name: &str| (name == "WEBKIT_DISABLE_DMABUF_RENDERER").then(|| "0".to_string());
        assert!(webkit_settings(set).is_empty());
        let gpu = |name: &str| (name == "GAMESPROUT_GPU_RENDERING").then(|| "1".to_string());
        assert!(webkit_settings(gpu).is_empty());
    }
}
