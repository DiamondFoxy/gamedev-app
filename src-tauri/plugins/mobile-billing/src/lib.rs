#![cfg(mobile)]

use serde::Serialize;
use tauri::{
    plugin::{Builder, PluginHandle, TauriPlugin},
    AppHandle, Manager, Runtime,
};

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_mobile_billing);

struct Store<R: Runtime>(PluginHandle<R>);

#[derive(serde::Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Request {
    action: String,
    user_id: String,
    key: String,
    interval: String,
}

#[tauri::command]
async fn store<R: Runtime>(
    app: AppHandle<R>,
    payload: Request,
) -> Result<serde_json::Value, String> {
    app.state::<Store<R>>()
        .0
        .run_mobile_plugin_async("store", payload)
        .await
        .map_err(|error| error.to_string())
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("mobile-billing")
        .invoke_handler(tauri::generate_handler![store])
        .setup(|app, api| {
            #[cfg(target_os = "android")]
            let plugin =
                api.register_android_plugin("com.gamedev.mobilebilling", "MobileBillingPlugin")?;
            #[cfg(target_os = "ios")]
            let plugin = api.register_ios_plugin(init_plugin_mobile_billing)?;
            app.manage(Store(plugin));
            Ok(())
        })
        .build()
}

#[cfg(target_os = "android")]
pub fn local_session<R: Runtime>(
    app: &AppHandle<R>,
    action: &str,
    token: Option<&str>,
) -> Result<Option<String>, String> {
    let response: serde_json::Value = app
        .state::<Store<R>>()
        .0
        .run_mobile_plugin(
            "localSession",
            serde_json::json!({ "action": action, "token": token }),
        )
        .map_err(|error| error.to_string())?;
    Ok(response
        .get("token")
        .and_then(|token| token.as_str())
        .map(str::to_owned))
}
