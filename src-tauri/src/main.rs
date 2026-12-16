#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    #[cfg(target_os = "linux")]
    game_dev_learning::linux_startup::prepare();
    game_dev_learning::run();
}
