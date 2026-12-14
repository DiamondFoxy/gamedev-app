use argon2::{
    password_hash::{PasswordHasher, SaltString},
    Argon2,
};
use rand_core::OsRng;
fn main() {
    println!("cargo:rerun-if-changed=../.env");
    let local = dotenvy::from_path_iter("../.env")
        .ok()
        .into_iter()
        .flatten()
        .filter_map(Result::ok)
        .collect::<std::collections::HashMap<_, _>>();
    let read = |key: &str| std::env::var(key).ok().or_else(|| local.get(key).cloned());
    println!("cargo:rerun-if-env-changed=VITE_RELAY_URL");
    if let Some(origin) = read("VITE_RELAY_URL").filter(|value| !value.trim().is_empty()).or_else(|| read("RELAY_URL")) {
        assert!(!origin.trim().contains(['\r', '\n']), "Invalid relay URL");
        println!("cargo:rustc-env=GDL_RELAY_ORIGIN={}", origin.trim());
    }
    println!("cargo:rerun-if-env-changed=ADMIN_SELF_REGISTRATION");
    let enabled = match read("ADMIN_SELF_REGISTRATION") {
        None => true,
        Some(value) if value.trim().eq_ignore_ascii_case("true") => true,
        Some(value) if value.trim().eq_ignore_ascii_case("false") => false,
        Some(_) => panic!("ADMIN_SELF_REGISTRATION must be true or false"),
    };
    println!("cargo:rustc-env=DEFAULT_ADMIN_SELF_REGISTRATION={enabled}");
    for key in [
        "SEED_TEST_ACCOUNTS",
        "SEED_ADMIN_PASSWORD",
        "SEED_PRO_PASSWORD",
        "SEED_FREE_PASSWORD",
    ] {
        println!("cargo:rerun-if-env-changed={key}");
    }
    if read("SEED_TEST_ACCOUNTS").as_deref() == Some("true") {
        let mut secrets = std::collections::HashSet::new();
        println!("cargo:rustc-env=SEED_TEST_ACCOUNTS=true");
        for role in ["ADMIN", "PRO", "FREE"] {
            let variable = format!("SEED_{role}_PASSWORD");
            let password = read(&variable)
                .filter(|p| p.chars().count() >= 8 && p.len() <= 1024)
                .unwrap_or_else(|| {
                    panic!("Set {variable} to at least 8 characters to enable test accounts.")
                });
            assert!(
                secrets.insert(password.clone()),
                "Test account passwords must be different."
            );
            let salt = SaltString::generate(&mut OsRng);
            let hash = Argon2::default()
                .hash_password(password.as_bytes(), &salt)
                .expect("hash test credential");
            println!("cargo:rustc-env=SEEDED_{role}_HASH={hash}");
        }
    }
    tauri_build::build()
}
