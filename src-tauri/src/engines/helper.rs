use super::Engine;
use std::{
    fs,
    io::{Cursor, Read},
    path::{Component, Path, PathBuf},
};

pub fn install(engine: Engine, project: &Path, archive: Vec<u8>) -> Result<(), String> {
    const LIMIT: usize = 5 * 1024 * 1024;
    if archive.is_empty() || archive.len() > LIMIT {
        return Err("Helper packages must be smaller than 5 MB.".into());
    }
    let project = project.canonicalize().map_err(|_| "Project folder does not exist.")?;
    let folder = match engine {
        Engine::Unity => {
            if !project.join("ProjectSettings/ProjectVersion.txt").is_file() {
                return Err("Select the root of a Unity project.".into());
            }
            "Assets"
        }
        Engine::Godot => {
            if !project.join("project.godot").is_file() {
                return Err("Select the folder containing project.godot.".into());
            }
            "addons"
        }
        Engine::Unreal => {
            let recognized = fs::read_dir(&project)
                .map_err(|error| error.to_string())?
                .flatten()
                .any(|entry| entry.path().extension().and_then(|ext| ext.to_str()) == Some("uproject"));
            if !recognized {
                return Err("Select the folder containing the Unreal .uproject file.".into());
            }
            "Plugins"
        }
    };

    let mut zip = zip::ZipArchive::new(Cursor::new(archive)).map_err(|_| "The helper package is not a ZIP file.")?;
    if zip.is_empty() || zip.len() > 128 {
        return Err("The helper package has an unsupported number of entries.".into());
    }
    let mut entries = Vec::<(PathBuf, Vec<u8>)>::new();
    let mut remaining = LIMIT;
    for index in 0..zip.len() {
        let entry = zip.by_index(index).map_err(|error| error.to_string())?;
        let path = entry.enclosed_name().ok_or("Unsafe ZIP entry.")?;
        let mut components = path.components();
        let belongs = matches!(components.next(), Some(Component::Normal(name)) if name == "GameDevLearningHelper");
        if !belongs || !components.clone().all(|component| matches!(component, Component::Normal(_))) || entry.is_symlink() {
            return Err("Helper files must stay in the GameDevLearningHelper directory.".into());
        }
        if entry.is_dir() { continue; }
        let relative: PathBuf = components.collect();
        if relative.as_os_str().is_empty() { return Err("Missing helper filename.".into()); }
        let mut data = Vec::new();
        entry.take(remaining as u64 + 1).read_to_end(&mut data).map_err(|error| error.to_string())?;
        remaining = remaining.checked_sub(data.len()).ok_or("The extracted helper exceeds 5 MB.")?;
        entries.push((relative, data));
    }
    if entries.is_empty() { return Err("The helper package has no files.".into()); }

    let parent = project.join(folder);
    fs::create_dir_all(&parent).map_err(|error| error.to_string())?;
    let parent = parent.canonicalize().map_err(|error| error.to_string())?;
    if !parent.starts_with(&project) {
        return Err("The project's plugin directory points outside the project.".into());
    }
    let target = parent.join("GameDevLearningHelper");
    if target.try_exists().map_err(|error| error.to_string())? {
        return Err("A helper is already installed in this project.".into());
    }
    let staging = tempfile::Builder::new().prefix(".helper-").tempdir_in(&parent).map_err(|error| error.to_string())?;
    for (relative, data) in entries {
        let path = staging.path().join(relative);
        fs::create_dir_all(path.parent().ok_or("Invalid helper path.")?).map_err(|error| error.to_string())?;
        let mut file = fs::OpenOptions::new().create_new(true).write(true).open(&path).map_err(|error| error.to_string())?;
        std::io::Write::write_all(&mut file, &data).map_err(|error| error.to_string())?;
    }
    fs::rename(staging.path(), &target).map_err(|error| error.to_string())?;
    Ok(())
}


