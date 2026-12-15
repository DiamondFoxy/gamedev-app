pub mod bridge;
mod helper;
pub mod lab;
use serde::Serialize;
use std::{
    env, fs,
    path::{Path, PathBuf},
    process::{Command, Stdio},
};

#[derive(Clone, Copy, serde::Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Engine {
    Unity,
    Unreal,
    Godot,
}

#[derive(Serialize)]
pub struct Editor {
    engine: &'static str,
    path: String,
    version: String,
}

impl Engine {
    fn label(self) -> &'static str {
        match self {
            Self::Unity => "unity",
            Self::Unreal => "unreal",
            Self::Godot => "godot",
        }
    }

    fn relative_executable(self) -> &'static str {
        match (self, cfg!(windows)) {
            (Self::Unity, true) => "Editor/Unity.exe",
            (Self::Unity, false) => "Editor/Unity",
            (Self::Unreal, true) => "Engine/Binaries/Win64/UnrealEditor.exe",
            (Self::Unreal, false) => "Engine/Binaries/Linux/UnrealEditor",
            (Self::Godot,true) => "Godot.exe",
            (Self::Godot,false) => "godot",
        }
    }

    fn executable_name(self) -> &'static str {
        self.relative_executable().rsplit('/').next().unwrap_or("")
    }
}

fn editor(engine: Engine, executable: &Path, version: String) -> Option<Editor> {
    let name = executable.file_name()?.to_str()?;
    let lower=name.to_ascii_lowercase();
    let fits = if engine==Engine::Godot {
        lower=="godot" || lower=="godot4" || lower=="godot.exe"
        || (lower.starts_with("godot_v4") && !lower.contains("_console") &&
            (if cfg!(windows){lower.ends_with(".exe")}else{lower.ends_with("x86_64")||lower.ends_with(".appimage")}))
    } else { name.eq_ignore_ascii_case(engine.executable_name()) };
    if !fits || !executable.is_file() {
        return None;
    }
    let canonical = executable.canonicalize().ok()?;
    Some(Editor {
        engine: engine.label(),
        path: canonical.to_str()?.to_owned(),
        version,
    })
}

fn scan(root: &Path, engine: Engine, result: &mut Vec<Editor>) {
    let direct = root.join(engine.relative_executable());
    if let Some(found) = editor(engine, &direct, "Detected installation".into()) {
        result.push(found);
    }
    let Ok(entries) = fs::read_dir(root) else { return };
    for entry in entries.flatten() {
        if let Some(found) = editor(engine, &entry.path().join(engine.relative_executable()), entry.file_name().to_string_lossy().into_owned()) {
            result.push(found);
        }
    }
}

#[cfg(windows)]
fn epic_manifest(result: &mut Vec<Editor>) {
    let Some(program_data) = env::var_os("ProgramData") else { return };
    let root = PathBuf::from(program_data).join("Epic/EpicGamesLauncher/Data/Manifests");
    let Ok(entries) = fs::read_dir(root) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|ext| ext.to_str()) != Some("item") {
            continue;
        }
        let Ok(raw) = fs::read_to_string(path) else { continue };
        let Ok(info) = serde_json::from_str::<serde_json::Value>(&raw) else { continue };
        let Some(install) = info["InstallLocation"].as_str() else { continue };
        let version = info["AppName"].as_str().unwrap_or("Detected installation");
        let executable = Path::new(install).join(Engine::Unreal.relative_executable());
        if let Some(found) = editor(Engine::Unreal, &executable, version.into()) {
            result.push(found);
        }
    }
}

#[tauri::command]
pub async fn detect_engines() -> Vec<Editor> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut found = Vec::new();
        if cfg!(windows) {
            for key in ["ProgramFiles", "ProgramFiles(x86)"] {
                if let Some(root) = env::var_os(key).map(PathBuf::from) {
                    scan(&root.join("Unity/Hub/Editor"), Engine::Unity, &mut found);
                    scan(&root.join("Epic Games"), Engine::Unreal, &mut found);
                }
            }
            #[cfg(windows)]
            epic_manifest(&mut found);
        } else {
            if let Some(home) = env::var_os("HOME").map(PathBuf::from) {
                for directory in ["Unity/Hub/Editor", "Unity/Hub", "Unity"] {
                    scan(&home.join(directory), Engine::Unity, &mut found);
                }
                for directory in ["UnrealEngine", "Unreal", "Epic Games"] {
                    scan(&home.join(directory), Engine::Unreal, &mut found);
                }
            }
            scan(Path::new("/opt/Unity/Hub/Editor"), Engine::Unity, &mut found);
            scan(Path::new("/opt"), Engine::Unreal, &mut found);
            scan(Path::new("/opt/unreal-engine"), Engine::Unreal, &mut found);
        }
        let mut godot_folders:Vec<PathBuf>=env::var_os("PATH").map(|value|env::split_paths(&value).collect()).unwrap_or_default();
        if cfg!(windows) {
            for key in ["ProgramFiles","LOCALAPPDATA","USERPROFILE"] {
                if let Some(root)=env::var_os(key).map(PathBuf::from) {
                    godot_folders.push(root.join("Godot"));
                    if key=="USERPROFILE" { godot_folders.push(root.join("Downloads")); }
                }
            }
        } else {
            godot_folders.extend([PathBuf::from("/usr/bin"),PathBuf::from("/opt/godot")]);
            if let Some(home)=env::var_os("HOME").map(PathBuf::from) { godot_folders.push(home.join("Godot")); }
        }
        for directory in godot_folders.into_iter().filter(|path|path.is_absolute()) {
            if let Ok(entries)=fs::read_dir(directory) {
                for entry in entries.flatten() {
                    if let Some(found_editor)=editor(Engine::Godot,&entry.path(),"Detected installation".into()){found.push(found_editor);}
                }
            }
        }
        found.sort_by(|a,b| a.engine.cmp(b.engine).then_with(|| b.version.cmp(&a.version)).then_with(|| a.path.cmp(&b.path)));
        let mut paths = std::collections::HashSet::new();
        found.retain(|editor| paths.insert(editor.path.clone()));
        found
    }).await.unwrap_or_default()
}

#[tauri::command]
pub fn validate_engine(engine: Engine, path: String) -> Result<Editor, String> {
    editor(engine, Path::new(&path), "Manually selected".into())
        .ok_or_else(|| format!("Choose an installed {} executable.", engine.executable_name()))
}

#[tauri::command]
pub fn launch_project(engine: Engine, path: String, project: String) -> Result<(), String> {
    let executable = validate_engine(engine, path)?;
    let project = PathBuf::from(project).canonicalize().map_err(|_| "Project path does not exist.".to_owned())?;
    let mut command = Command::new(executable.path);
    match engine {
        Engine::Unity => {
            if !project.join("Assets").is_dir() || !project.join("ProjectSettings/ProjectVersion.txt").is_file() {
                return Err("Select a Unity project directory containing Assets and ProjectSettings.".into());
            }
            command.arg("-projectPath").arg(&project);
        }
        Engine::Unreal => {
            if !project.is_file() || !project.extension().and_then(|ext| ext.to_str()).is_some_and(|ext| ext.eq_ignore_ascii_case("uproject")) {
                return Err("Select an Unreal .uproject file.".into());
            }
            command.arg(&project);
        }
    Engine::Godot => {
            if !project.join("project.godot").is_file() {
                return Err("Select the folder containing project.godot.".into());
            }
            command.arg("--editor").arg("--path").arg(&project);
        }
    }
    command.stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    let mut child = command.spawn().map_err(|error| format!("Could not start the editor: {error}"))?;
    std::thread::spawn(move || { let _ = child.wait(); });
    Ok(())
}


#[tauri::command]
pub async fn install_helper(engine: Engine, project: String, archive: Vec<u8>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || helper::install(engine, Path::new(&project), archive)).await.map_err(|error| error.to_string())?
}




