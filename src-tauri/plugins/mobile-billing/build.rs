fn main() {
    tauri_plugin::Builder::new(&["store"])
        .android_path("android")
        .ios_path("ios")
        .build();
}
