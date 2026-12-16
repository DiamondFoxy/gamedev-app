mod device_state;
#[cfg(any(target_os = "linux", test))]
pub mod linux_startup;
#[cfg(desktop)]
mod engines;
mod local_accounts;
mod local_sessions;
mod local_support;
mod local_content;
mod local_export;
mod update_download;
#[cfg(desktop)]
mod oauth_loopback;

#[cfg(desktop)]
fn has_updater_config(config: &tauri::Config) -> bool {
    config
        .plugins
        .0
        .get("updater")
        .is_some_and(|value| !value.is_null())
}

#[cfg(desktop)]
#[tauri::command]
fn updater_configured(app: tauri::AppHandle) -> bool {
    has_updater_config(app.config())
}

#[cfg(desktop)]
#[tauri::command]
fn restart_after_update(app: tauri::AppHandle) {
    app.restart();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let context = tauri::generate_context!();
    let app = tauri::Builder::default().manage(local_accounts::LocalSession::default());
    #[cfg(desktop)]
    let app = app.plugin(tauri_plugin_single_instance::init(
        |handle, _arguments, _working_directory| {
            use tauri::Manager;
            // A second launch (app menu, dock) brings the running window back,
            // even when it is minimized or hidden, instead of doing nothing.
            if let Some(window) = handle.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
            #[cfg(target_os = "linux")]
            linux_startup::log("another launch raised the open window");
        },
    ));
    let app = app
        .plugin(
            tauri::plugin::Builder::<tauri::Wry, ()>::new("offline-webview")
                .js_init_script(include_str!("offline_webview.js"))
                .build(),
        )
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init());

    #[cfg(desktop)]
    let app = {
        let app = app
            .plugin(tauri_plugin_autostart::Builder::new().build())
            .manage(engines::bridge::Bridge::start());
        let app = if has_updater_config(context.config()) {
            app.plugin(tauri_plugin_updater::Builder::new().build())
        } else {
            app
        };
        app.invoke_handler(tauri::generate_handler![
            engines::detect_engines,
            engines::validate_engine,
            engines::launch_project,
            engines::install_helper,
            engines::lab::send_lab_script,
            engines::bridge::engine_bridge_publish,
            engines::bridge::engine_bridge_status,
            updater_configured,
            restart_after_update,
            update_download::release_download_kind,
            update_download::fetch_release_metadata,
            update_download::download_verified_release,
            local_accounts::local_account,
            oauth_loopback::oauth_loopback,
            local_support::local_support,
            local_content::local_content,
            device_state::local_backup,
            local_export::save_local_export,
            device_state::local_profile_snapshot,
            device_state::local_state_batch,
            device_state::local_state_read,
            device_state::local_state_write,
        ])
    };
    #[cfg(mobile)]
    let app = app
        .plugin(tauri_plugin_mobile_billing::init())
        .invoke_handler(tauri::generate_handler![
            device_state::local_profile_snapshot,
            device_state::local_state_batch,
            device_state::local_state_read,
            device_state::local_state_write,
            local_accounts::local_account,
            local_support::local_support,
            local_content::local_content,
            device_state::local_backup,
            local_export::save_local_export,
            update_download::release_download_kind,
            update_download::fetch_release_metadata,
            update_download::download_verified_release
        ]);

    #[cfg(target_os = "linux")]
    let app = app.setup(|_| {
        linux_startup::log("window created");
        Ok(())
    });
    app.run(context).expect("failed to start application");
}
