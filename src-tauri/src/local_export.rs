use std::io::Write;
use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_fs::{FsExt, OpenOptions};

#[tauri::command]
pub async fn save_local_export(app: AppHandle, kind: String, body: String) -> Result<bool, String> {
    let (filename, extension, title) = match kind.as_str() {
        "backup" => (
            "game-learning.gdqbackup",
            "gdqbackup",
            "Save encrypted backup",
        ),
        "content" => ("game-learning-content.json", "json", "Export content pack"),
        "theme" => ("game-learning-theme.json", "json", "Export theme"),
        _ => return Err("Unknown export type.".into()),
    };
    if body.len() > 55_000_000 {
        return Err("The export is too large.".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let target = app
            .dialog()
            .file()
            .set_title(title)
            .set_file_name(filename)
            .add_filter(extension, &[extension])
            .blocking_save_file();
        let Some(target) = target else {
            return Ok(false);
        };
        let mut options = OpenOptions::new();
        options.write(true).create(true).truncate(true);
        let mut file = app
            .fs()
            .open(target, options)
            .map_err(|error| error.to_string())?;
        file.write_all(body.as_bytes())
            .map_err(|error| error.to_string())?;
        file.flush().map_err(|error| error.to_string())?;
        Ok(true)
    })
    .await
    .map_err(|error| error.to_string())?
}
