use crate::local_sessions;
use argon2::{
    password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand_core::{OsRng, RngCore};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use serde_json::{json, Value};
use std::{
    path::Path,
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::{AppHandle, Emitter, Manager};
use uuid::Uuid;

pub const STATE_KEYS: &[&str] = &[
    "guest-learning",
    "guest-rewards",
    "knowledge-device",
    "lab-device",
    "app-preferences",
    "last-route",
    "help-checklist",
];
const SEED: &[(&str, &str, &str, Option<&str>)] = &[
    (
        "admin@test.app",
        "Administrator",
        "admin",
        option_env!("SEEDED_ADMIN_HASH"),
    ),
    (
        "pro@test.app",
        "Creator Tier Learner",
        "pro",
        option_env!("SEEDED_PRO_HASH"),
    ),
    (
        "free@test.app",
        "Free Learner",
        "free",
        option_env!("SEEDED_FREE_HASH"),
    ),
];

#[derive(Default)]
pub struct LocalSession(Mutex<SessionState>);
#[derive(Default)]
struct SessionState {
    owner: Option<String>,
    initialized: bool,
    admin_until: i64,
    signed_until: i64,
}
#[derive(Serialize)]
pub struct User {
    id: String,
    email: String,
    name: String,
    pub role: String,
    avatar: String,
    username: Option<String>,
    must_change: bool,
    admin_mode: bool,
}
const SCHEMA: &str = "
    CREATE TABLE IF NOT EXISTS users(
        id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL, recovery_hash TEXT,
        role TEXT NOT NULL CHECK(role IN ('free','plus','pro','admin')), avatar TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL, last_login INTEGER, failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER NOT NULL DEFAULT 0, must_change INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS admin_audit(
        id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL,
        subject TEXT NOT NULL, at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_locks(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS local_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS profile_names(
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        changed_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_state(name TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS learner_state(
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,value TEXT NOT NULL,PRIMARY KEY(user_id,name)
    );
    CREATE TABLE IF NOT EXISTS local_content(
        id INTEGER PRIMARY KEY CHECK(id=1),published TEXT NOT NULL DEFAULT '{}',
        draft TEXT,revision INTEGER NOT NULL DEFAULT 0
    );
    INSERT OR IGNORE INTO local_content(id) VALUES(1);
    CREATE TABLE IF NOT EXISTS content_history(
        id INTEGER PRIMARY KEY, content TEXT NOT NULL, published_at INTEGER NOT NULL
    );
";
pub fn failure(error: impl std::fmt::Display) -> String {
    error.to_string()
}
fn valid_username(name: &str) -> bool {
    (3..=20).contains(&name.len()) && name.bytes().all(|value| value.is_ascii_alphanumeric() || value == b'_')
}
pub fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}
pub fn data_dir(app: &AppHandle) -> Result<std::path::PathBuf, String> { app.path().app_data_dir().map_err(failure) }
pub fn database(app: &AppHandle) -> Result<Connection, String> {
    let dir = app.path().app_data_dir().map_err(failure)?;
    std::fs::create_dir_all(&dir).map_err(failure)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(0o700)).map_err(failure)?;
    }
    let mut db = Connection::open(dir.join("learning.sqlite3")).map_err(failure)?;
    db.busy_timeout(std::time::Duration::from_secs(10))
        .map_err(failure)?;
    db.execute_batch("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;")
        .map_err(failure)?;
    static INITIALIZED: Mutex<bool> = Mutex::new(false);
    let mut initialized = INITIALIZED.lock().map_err(failure)?;
    if !*initialized {
        db.execute_batch(SCHEMA).map_err(failure)?;
        allow_plus_role(&mut db)?;
        local_sessions::init(&db).map_err(failure)?;
        remove_legacy_admin_setup(&db)?;
        seed(&mut db)?;
        *initialized = true;
    }
    drop(initialized);
    let backup_app = app.clone();
    static BACKUP: std::sync::Once = std::sync::Once::new();
    BACKUP.call_once(move || {
        std::thread::spawn(move || {
            if let Err(error) = daily_backup(&backup_app) {
                eprintln!("Learning database backup: {error}");
            }
        });
    });
    Ok(db)
}
/// Databases created before Learner Plus only accept free, pro and admin.
/// Rebuild the users table with the wider role check, keeping every row.
fn allow_plus_role(db: &mut Connection) -> Result<(), String> {
    let definition: String = db
        .query_row("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'", [], |row| row.get(0))
        .map_err(failure)?;
    if definition.contains("'plus'") {
        return Ok(());
    }
    let rebuilt = definition
        .replacen("CREATE TABLE users", "CREATE TABLE users_plus", 1)
        .replacen("CHECK(role IN ('free','pro','admin'))", "CHECK(role IN ('free','plus','pro','admin'))", 1);
    if !rebuilt.contains("'plus'") || !rebuilt.contains("users_plus") {
        return Err("Could not upgrade the local accounts table.".into());
    }
    db.execute_batch("PRAGMA foreign_keys=OFF;").map_err(failure)?;
    let result = (|| {
        let tx = db.transaction().map_err(failure)?;
        tx.execute_batch(&rebuilt).map_err(failure)?;
        tx.execute_batch(
            "INSERT INTO users_plus SELECT * FROM users; DROP TABLE users; ALTER TABLE users_plus RENAME TO users;",
        )
        .map_err(failure)?;
        let broken: i64 = tx
            .query_row("SELECT count(*) FROM pragma_foreign_key_check", [], |row| row.get(0))
            .map_err(failure)?;
        if broken > 0 {
            return Err("The local accounts upgrade found broken links.".into());
        }
        tx.commit().map_err(failure)
    })();
    db.execute_batch("PRAGMA foreign_keys=ON;").map_err(failure)?;
    result
}
fn daily_backup(app: &AppHandle) -> Result<(), String> {
    let dir = app.path().app_data_dir().map_err(failure)?;
    let backup = dir.join("daily-backups");
    std::fs::create_dir_all(&backup).map_err(failure)?;
    let mut previous = None;
    loop {
        let day = now() / 86400;
        if previous != Some(day) {
            if let Err(error) = daily_copy(&dir, &backup, day) {
                eprintln!("Learning database backup: {error}");
            } else {
                previous = Some(day);
            }
        }
        std::thread::sleep(std::time::Duration::from_secs(300));
    }
}
fn daily_copy(dir: &Path, backup: &Path, day: i64) -> Result<(), String> {
    let target = backup.join(format!("learning-{day:08}.sqlite3"));
    if !target.exists() {
        let temporary = backup.join("pending.sqlite3");
        let source = Connection::open(dir.join("learning.sqlite3")).map_err(failure)?;
        source
            .busy_timeout(std::time::Duration::from_secs(10))
            .map_err(failure)?;
        source
            .backup(rusqlite::MAIN_DB, &temporary, None)
            .map_err(failure)?;
        std::fs::rename(&temporary, &target).map_err(failure)?;
    }
    let mut files: Vec<_> = std::fs::read_dir(backup)
        .map_err(failure)?
        .filter_map(Result::ok)
        .map(|item| item.path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| {
                    name.strip_prefix("learning-")
                        .and_then(|v| v.strip_suffix(".sqlite3"))
                        .is_some_and(|day| {
                            day.len() == 8 && day.bytes().all(|b| b.is_ascii_digit())
                        })
                })
        })
        .collect();
    files.sort_unstable();
    let extra = files.len().saturating_sub(7);
    for old in files.into_iter().take(extra) {
        std::fs::remove_file(old).map_err(failure)?;
    }
    Ok(())
}
pub fn hash(secret: &str) -> Result<String, String> {
    Argon2::default()
        .hash_password(secret.as_bytes(), &SaltString::generate(&mut OsRng))
        .map(|value| value.to_string())
        .map_err(failure)
}
pub fn verifies(secret: &str, value: &str) -> bool {
    if secret.len() > 1024 {
        return false;
    }
    PasswordHash::new(value).ok().is_some_and(|value| {
        Argon2::default()
            .verify_password(secret.as_bytes(), &value)
            .is_ok()
    })
}
pub fn random_code() -> String {
    let mut bytes = [0u8; 24];
    OsRng.fill_bytes(&mut bytes);
    URL_SAFE_NO_PAD.encode(bytes)
}
fn password(data: &Value, key: &str) -> Result<String, String> {
    let secret = field(data, key)?;
    if secret.chars().count() < 8 || secret.len() > 1024 {
        return Err("Use a password of at least 8 characters.".into());
    }
    Ok(secret.to_owned())
}
pub fn field<'a>(data: &'a Value, key: &str) -> Result<&'a str, String> {
    data.get(key)
        .and_then(Value::as_str)
        .ok_or_else(|| format!("Missing {key}."))
}
fn login_id(data: &Value) -> Result<String, String> {
    let email = field(data, "email")?.trim().to_lowercase();
    if email.len() < 3
        || email.len() > 254
        || email.chars().any(|c| c.is_whitespace() || c.is_control())
    {
        return Err("Enter a username or email with at least 3 characters and no spaces.".into());
    }
    Ok(email)
}
fn seed(db: &mut Connection) -> Result<(), String> {
    if option_env!("SEED_TEST_ACCOUNTS") != Some("true") {
        return Ok(());
    }
    let existed = db.query_row("SELECT EXISTS(SELECT 1 FROM users) OR EXISTS(SELECT 1 FROM local_meta WHERE key='seeded')",[],|r|r.get::<_,bool>(0)).map_err(failure)?;
    if existed {
        return Ok(());
    }
    let tx = db
        .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
        .map_err(failure)?;
    if !tx.query_row("SELECT EXISTS(SELECT 1 FROM users) OR EXISTS(SELECT 1 FROM local_meta WHERE key='seeded')",[],|r|r.get::<_,bool>(0)).map_err(failure)? {
        for (email,name,role,secret) in SEED {
            let Some(secret)=secret else { return Err("Test-account password missing from this build.".into()); };
            tx.execute("INSERT INTO users(id,name,email,password_hash,role,created_at,must_change) VALUES(?1,?2,?3,?4,?5,?6,1)",
                params![Uuid::new_v4().to_string(),name,email,secret,role,now()]).map_err(failure)?;
        }
        tx.execute("INSERT INTO local_meta(key,value) VALUES('seeded','1')",[]).map_err(failure)?;
    }
    tx.commit().map_err(failure)
}
fn user(db: &Connection, id: &str) -> Result<User, String> {
    db.query_row(
        "SELECT id,email,name,role,avatar,must_change,(SELECT username FROM profile_names WHERE user_id=users.id) FROM users WHERE id=?1",
        [id],
        |r| {
            Ok(User {
                id: r.get(0)?,
                email: r.get(1)?,
                name: r.get(2)?,
                role: r.get(3)?,
                avatar: r.get(4)?,
                username: r.get(6)?,
                must_change: r.get(5)?,
                admin_mode: false,
            })
        },
    )
    .map_err(|_| "Account unavailable.".into())
}
fn lock_state<'a>(
    state: &'a LocalSession,
    app: &AppHandle,
    db: &Connection,
) -> Result<std::sync::MutexGuard<'a, SessionState>, String> {
    let mut state = state.0.lock().map_err(failure)?;
    if !state.initialized {
        state.owner = local_sessions::restore(app, db).unwrap_or_else(|_| { local_sessions::event(db, "Secure session restoration failed."); None });
        state.initialized = true;
        state.signed_until = now() + local_sessions::LIFETIME;
        if let Some(owner) = state.owner.as_deref() {
            state.admin_until = db.query_row("SELECT CAST(value AS INTEGER) FROM local_meta WHERE key=?1", [format!("admin-mode:{owner}")], |row| row.get(0)).optional().map_err(failure)?.unwrap_or(0);
        }
    }
    if let Some(owner)=state.owner.as_deref() {
        if state.signed_until <= now() || !local_sessions::is_current(db,owner)? || locked_by_admin(db, owner)? {
            local_sessions::revoke(app,db,Some(owner))?;
            state.owner=None;
            state.admin_until=0;
        }
    }
    Ok(state)
}
pub fn active(app: &AppHandle, db: &Connection) -> Result<Option<String>, String> {
    Ok(lock_state(&app.state::<LocalSession>(), app, db)?
        .owner
        .clone())
}
const ADMIN_IDLE: i64 = 8 * 3600;
fn elevated(state: &SessionState, account: &User) -> bool {
    account.role == "admin" && !account.must_change && state.admin_until > now()
}
fn identity(db: &Connection, state: &SessionState) -> Option<User> {
    state.owner.as_deref().and_then(|id| user(db, id).ok()).map(|mut account| {
        account.admin_mode = elevated(state, &account);
        account
    })
}
fn locked_by_admin(db: &Connection, id: &str) -> Result<bool, String> {
    db.query_row("SELECT EXISTS(SELECT 1 FROM admin_locks WHERE user_id=?1)", [id], |row| row.get(0)).map_err(failure)
}
pub fn audit(db: &Connection, actor: &str, action: &str, subject: &str) -> Result<(), String> {
    db.execute("INSERT INTO admin_audit(actor,action,subject,at) VALUES(?1,?2,?3,?4)", params![actor,action,subject,now()]).map(|_| ()).map_err(failure)
}
fn set_admin_mode(db: &Connection, state: &mut SessionState, on: bool) -> Result<(), String> {
    let until = if on { now() + ADMIN_IDLE } else { 0 };
    if let Some(id) = state.owner.as_deref() {
        let key = format!("admin-mode:{id}");
        if on && local_sessions::remembered(db) {
            db.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES(?1,?2)", params![key,until]).map_err(failure)?;
        } else {
            db.execute("DELETE FROM local_meta WHERE key=?1", [key]).map_err(failure)?;
        }
    }
    state.admin_until = until;
    Ok(())
}
fn needs_first_admin(db: &Connection) -> Result<bool, String> {
    db.query_row("SELECT NOT EXISTS(SELECT 1 FROM users WHERE role='admin')", [], |row| row.get(0)).map_err(failure)
}
fn protect_last_admin(db: &Connection, target: &User) -> Result<(), String> {
    if target.role == "admin" {
        let other = db.query_row("SELECT EXISTS(SELECT 1 FROM users u WHERE u.role='admin' AND u.id<>?1 AND NOT EXISTS(SELECT 1 FROM admin_locks l WHERE l.user_id=u.id))", [&target.id], |row| row.get::<_,bool>(0)).map_err(failure)?;
        if !other { return Err("The last available admin cannot be deleted, demoted, or locked.".into()); }
    }
    Ok(())
}
pub fn admin(app: &AppHandle, db: &Connection) -> Result<String, String> {
    let manager = app.state::<LocalSession>();
    let state = lock_state(&manager, app, db)?;
    let id = state.owner.clone().ok_or("Administrator access required.")?;
    let account = user(db, &id)?;
    if !elevated(&state, &account) {
        return Err("Administrator access required.".into());
    }
    Ok(id)
}
#[derive(Clone, Copy)]
enum Enrollment<'a> {
    Free,
    FirstAdmin,
    SelfRegistration,
    ByAdmin { actor: &'a str, role: &'a str },
}

const ASK_EXISTING_ADMIN: &str = "Admin self-registration is disabled on this device.";

fn remove_legacy_admin_setup(db: &Connection) -> Result<(), String> {
    let exists = db.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND name='admin_setup')",
        [], |row| row.get::<_,bool>(0),
    ).map_err(failure)?;
    if exists {
        db.execute_batch("PRAGMA secure_delete=ON; DROP TABLE IF EXISTS admin_setup; PRAGMA wal_checkpoint(TRUNCATE);").map_err(failure)?;
    }
    Ok(())
}

fn self_registration(db: &Connection) -> Result<bool, String> {
    let saved = db.query_row("SELECT value FROM local_meta WHERE key='admin-self-registration'",
        [], |row| row.get::<_,String>(0)).optional().map_err(failure)?;
    Ok(saved.map_or(env!("DEFAULT_ADMIN_SELF_REGISTRATION") == "true", |value| value == "on"))
}

fn require_self_registration(db: &Connection) -> Result<(), String> {
    if self_registration(db)? { Ok(()) } else { Err(ASK_EXISTING_ADMIN.into()) }
}

fn enrollment_status(db: &Connection) -> Result<Value, String> {
    Ok(json!({"enabled": self_registration(db)?}))
}

fn add_user(db: &mut Connection, data: &Value, enrollment: Enrollment<'_>) -> Result<(User, String), String> {
    let email = login_id(data)?;
    let name = field(data, "name")?.trim();
    if name.is_empty() || name.chars().count() > 100 {
        return Err("Enter a name up to 100 characters.".into());
    }
    let password_hash = hash(&password(data, "password")?)?;
    let code = random_code();
    let recovery_hash = hash(&code)?;
    let id = Uuid::new_v4().to_string();
    let tx = db
        .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
        .map_err(failure)?;
    let (role, audit_entry) = match enrollment {
        Enrollment::Free if needs_first_admin(&tx)? =>
            return Err("Create the first admin account first.".into()),
        Enrollment::Free => ("free", None),
        Enrollment::FirstAdmin if !needs_first_admin(&tx)? =>
            return Err("This device already has an admin.".into()),
        Enrollment::FirstAdmin => ("admin", Some((email.clone(), "Created first admin"))),
        Enrollment::ByAdmin { actor, role } if ["free", "plus", "pro", "admin"].contains(&role) =>
            (role, Some((actor.to_owned(), if role=="admin" {"Created admin"} else {"Created user"}))),
        Enrollment::ByAdmin { .. } => {
            return Err("Choose Free, Learner Plus, Creator Tier, or Admin.".into())
        }
        Enrollment::SelfRegistration => {
            if needs_first_admin(&tx)? { return Err("Use first-admin setup for this device.".into()); }
            require_self_registration(&tx)?;
            ("admin", Some((email.clone(), "Self-registered as admin")))
        }
    };
    if tx
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM users WHERE email=?1)",
            [&email],
            |r| r.get::<_, bool>(0),
        )
        .map_err(failure)?
    {
        return Err("An account already uses that username or email.".into());
    }
    tx.execute("INSERT INTO users(id,name,email,password_hash,recovery_hash,role,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7)",
        params![id,name,email,password_hash,recovery_hash,role,now()]).map_err(failure)?;
    if !matches!(enrollment, Enrollment::ByAdmin { .. }) { merge_guest(&tx, &id)?; }
    if let Some((actor, action)) = audit_entry { audit(&tx, &actor, action, &email)?; }
    let account = user(&tx, &id)?;
    tx.commit().map_err(failure)?;
    Ok((account, code))
}
fn merge_guest(tx: &rusqlite::Transaction<'_>, id: &str) -> Result<(), String> {
    for key in STATE_KEYS {
        let guest: Option<String> = tx.query_row(
            "SELECT value FROM app_state WHERE name=?1", [key], |row| row.get(0)
        ).optional().map_err(failure)?;
        let Some(guest) = guest else { continue };
        let existing: Option<String> = tx.query_row(
            "SELECT value FROM learner_state WHERE user_id=?1 AND name=?2", params![id, key],
            |row| row.get(0)
        ).optional().map_err(failure)?;
        let value = match existing {
            None => guest,
            Some(existing) => merge_profile_value(key, &existing, &guest)?,
        };
        tx.execute("INSERT INTO learner_state(user_id,name,value) VALUES(?1,?2,?3) ON CONFLICT(user_id,name) DO UPDATE SET value=excluded.value",
            params![id,key,value]).map_err(failure)?;
        tx.execute("DELETE FROM app_state WHERE name=?1", [key]).map_err(failure)?;
    }
    Ok(())
}

fn merge_profile_value(key: &str, existing: &str, guest: &str) -> Result<String, String> {
    if !matches!(key, "guest-learning" | "guest-rewards" | "lab-device" | "knowledge-device") {
        return Ok(existing.to_owned());
    }
    let mut saved: Value = serde_json::from_str(existing).map_err(failure)?;
    let incoming: Value = serde_json::from_str(guest).map_err(failure)?;
    let account = &mut saved["state"];
    let guest = &incoming["state"];
    let keep_missing = |target: &mut Value, source: &Value| {
        if let Some(source) = source.as_object() {
            if !target.is_object() { *target = json!({}); }
            if let Some(target) = target.as_object_mut() {
                for (key, value) in source { target.entry(key.clone()).or_insert_with(|| value.clone()); }
            }
        }
    };
    match key {
        "guest-learning" => {
            keep_missing(&mut account["activities"], &guest["activities"]);
            if account["position"]["time"].as_str() < guest["position"]["time"].as_str() {
                account["position"] = guest["position"].clone();
                account["last"] = guest["last"].clone();
            }
            account["dismissed"] = json!(account["dismissed"].as_bool().unwrap_or(false) || guest["dismissed"].as_bool().unwrap_or(false));
        }
        "guest-rewards" => {
            let target = &mut account["state"];
            let source = &guest["state"];
            for name in ["xp", "gems", "earned_gems"] {
                target[name] = json!(target[name].as_u64().unwrap_or(0).max(source[name].as_u64().unwrap_or(0)));
            }
            if target["last_checkin"].as_str() < source["last_checkin"].as_str() {
                target["last_checkin"] = source["last_checkin"].clone();
                target["streak"] = source["streak"].clone();
            }
            if target["trial_at"].is_null() { target["trial_at"] = source["trial_at"].clone(); }
            keep_missing(&mut target["inventory"], &source["inventory"]);
            keep_missing(&mut target["claimed_at"], &source["claimed_at"]);
            append_unique(&mut target["claims"], &source["claims"], |a,b| a == b);
        }
        "lab-device" => {
            for name in ["attempts", "drafts", "hints"] { keep_missing(&mut account[name], &guest[name]); }
            append_unique(&mut account["snippets"], &guest["snippets"], |a,b| a["id"] == b["id"]);
        }
        "knowledge-device" => keep_missing(&mut account["local"], &guest["local"]),
        _ => {}
    }
    serde_json::to_string(&saved).map_err(failure)
}

fn append_unique(target: &mut Value, source: &Value, matches: impl Fn(&Value, &Value) -> bool) {
    if let Some(source) = source.as_array() {
        if !target.is_array() { *target = json!([]); }
        if let Some(target) = target.as_array_mut() {
            for entry in source {
                if !target.iter().any(|existing| matches(existing, entry)) {
                    target.push(entry.clone());
                }
            }
        }
    }
}

fn authenticate(
    db: &Connection,
    email: &str,
    secret: &str,
    recovery: bool,
) -> Result<String, String> {
    let row=db.query_row("SELECT id,password_hash,recovery_hash,failed_attempts,locked_until FROM users WHERE email=?1",[email],
        |r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?,r.get::<_,Option<String>>(2)?,r.get::<_,i64>(3)?,r.get::<_,i64>(4)?))).optional().map_err(failure)?;
    let Some((id, password, code, attempts, locked)) = row else {
        let _ = hash("placeholder-password");
        return Err("Wrong username or credentials.".into());
    };
    if locked_by_admin(db, &id)? { return Err("This account is locked by an administrator.".into()); }
    let stamp = now();
    if locked > stamp {
        return Err("Account locked. Try again in five minutes.".into());
    }
    let digest = if recovery {
        code.as_deref().unwrap_or("")
    } else {
        &password
    };
    if !verifies(secret, digest) {
        let count = if locked > 0 { 1 } else { attempts + 1 };
        db.execute(
            "UPDATE users SET failed_attempts=?1,locked_until=?2 WHERE id=?3",
            params![count, if count >= 5 { stamp + 300 } else { 0 }, id],
        )
        .map_err(failure)?;
        return if count >= 5 {
            Err("Account locked. Try again in five minutes.".into())
        } else {
            Err("Wrong username or credentials.".into())
        };
    }
    db.execute(
        "UPDATE users SET last_login=?1,failed_attempts=0,locked_until=0 WHERE id=?2",
        params![stamp, id],
    )
    .map_err(failure)?;
    Ok(id)
}

/// Google and GitHub sign-ins linked to a device account, shown in Settings → Account.
fn linked_providers(db: &Connection, id: &str) -> Result<Vec<String>, String> {
    let saved: Option<String> = db
        .query_row("SELECT value FROM local_meta WHERE key=?1", [format!("linked:{id}")], |row| row.get(0))
        .optional()
        .map_err(failure)?;
    Ok(saved.and_then(|value| serde_json::from_str(&value).ok()).unwrap_or_default())
}
fn remember_providers(db: &Connection, id: &str, profile: &Value) -> Result<(), String> {
    let mut known = linked_providers(db, id)?;
    for provider in profile["providers"].as_array().into_iter().flatten().filter_map(Value::as_str) {
        if matches!(provider, "google" | "github") && !known.iter().any(|item| item == provider) {
            known.push(provider.to_string());
        }
    }
    db.execute(
        "INSERT OR REPLACE INTO local_meta(key,value) VALUES(?1,?2)",
        params![format!("linked:{id}"), serde_json::to_string(&known).map_err(failure)?],
    )
    .map_err(failure)?;
    Ok(())
}
fn remember_requested(app: &AppHandle, db: &Connection, id: &str, data: &Value) -> Option<&'static str> {
    if data["remember"].as_bool().unwrap_or(true) && local_sessions::remember(app, db, id).is_err() {
        Some("Signed in for now. Secure storage could not save this session.")
    } else {None}
}
#[tauri::command]
pub async fn local_account(app: AppHandle, action: String, data: Value) -> Result<Value, String> {
    let social = if action == "socialSignIn" {
        let origin = option_env!("GDL_RELAY_ORIGIN").ok_or("Social sign-in isn’t set up yet.")?;
        let relay = reqwest::Url::parse(origin).map_err(|_| "Invalid relay configuration.")?;
        if relay.scheme() != "https" || !relay.username().is_empty() || relay.password().is_some() {
            return Err("Invalid relay configuration.".into());
        }
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .timeout(std::time::Duration::from_secs(15))
            .build().map_err(|_| "Could not initialize sign-in.")?;
        let response = client.post(relay.join("/auth/exchange").map_err(|_| "Invalid relay configuration.")?)
            .json(&json!({"code": field(&data,"code")?, "state": field(&data,"state")?, "verifier": field(&data,"verifier")?}))
            .send().await.map_err(|_| "Could not reach the sign-in relay.")?
            .error_for_status().map_err(|_| "The sign-in code expired or could not be verified.")?
            .json::<Value>().await.map_err(|_| "The relay returned an invalid account.")?;
        Some(response["user"].clone())
    } else { None };
    let broadcast = matches!(action.as_str(), "socialSignIn"|"signup"|"signin"|"recover"|"signout"|"signoutAll"|"delete"|"update"|"change"|"adminRole"|"adminReset"|"adminLock"|"adminDelete"|"adminEdit"|"adminCreate"|"adminMode"|"userMode"|"setupAdmin"|"registerAdmin"|"upgradeAdmin");
    let events = app.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let mut db=database(&app)?;
        let manager=app.state::<LocalSession>();
        let mut session=lock_state(&manager,&app,&db)?;
        let owner=session.owner.clone();
        match action.as_str() {
            "socialSignIn" => {
                let profile = social.ok_or("Invalid relay account.")?;
                let relay_id = Uuid::parse_str(field(&profile,"id")?).map_err(|_| "Invalid relay account.")?;
                let key = format!("relay-owner:{relay_id}");
                let linked: Option<String> = db.query_row("SELECT value FROM local_meta WHERE key=?1", [&key], |row| row.get(0))
                    .optional().map_err(failure)?;
                let admin = data["admin"].as_bool().unwrap_or(false);
                let link_to = if data["link"].as_bool().unwrap_or(false) { Some(owner.clone().ok_or("Sign in first.")?) } else { None };
                let id = if let Some(current) = link_to {
                    if linked.as_ref().is_some_and(|other| other != &current && user(&db,other).is_ok()) {
                        return Err("This sign-in is already linked to another account on this device.".into());
                    }
                    db.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES(?1,?2)",params![key,current]).map_err(failure)?;
                    current
                } else if let Some(id) = linked.filter(|id| user(&db,id).is_ok()) {
                    if locked_by_admin(&db,&id)? {return Err("This device account is locked.".into());}
                    id
                } else {
                    let enrollment = if !admin { Enrollment::Free }
                        else if needs_first_admin(&db)? { Enrollment::FirstAdmin }
                        else { Enrollment::SelfRegistration };
                    let data = json!({
                        "email": field(&profile,"email")?,
                        "name": field(&profile,"name")?,
                        "password": format!("{}{}",Uuid::new_v4(),Uuid::new_v4())
                    });
                    let (account, _) = add_user(&mut db,&data,enrollment)?;
                    db.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES(?1,?2)",params![key,account.id]).map_err(failure)?;
                    account.id
                };
                remember_providers(&db,&id,&profile)?;
                let account = user(&db,&id)?;
                if admin && account.role != "admin" {
                    let tx = db.transaction().map_err(failure)?;
                    require_self_registration(&tx)?;
                    tx.execute("UPDATE users SET role='admin' WHERE id=?1",[&id]).map_err(failure)?;
                    audit(&tx,&account.email,"Self-registered as admin using social sign-in",&account.email)?;
                    tx.commit().map_err(failure)?;
                }
                local_sessions::revoke(&app,&db,session.owner.as_deref())?;
                session.owner = Some(id.clone());
                session.signed_until = now() + local_sessions::LIFETIME;
                let warning = remember_requested(&app,&db,&id,&data);
                set_admin_mode(&db,&mut session,admin)?;
                Ok(json!({"user":identity(&db,&session),"warning":warning}))
            }
            "session" => Ok(json!(identity(&db,&session))),
            "bootstrap" => {
                let route = if let Some(id)=owner.as_deref() {
                    db.query_row("SELECT value FROM learner_state WHERE user_id=?1 AND name='last-route'",[id],|r| r.get::<_,String>(0)).optional().map_err(failure)?
                } else {None};
                Ok(json!({"user":identity(&db,&session),"route":route,"needsAdmin":needs_first_admin(&db)?}))
            }
            "accounts" => {
                let mut stmt=db.prepare("SELECT id,email,name,avatar FROM users ORDER BY email=(SELECT value FROM local_meta WHERE key='last-email') DESC,last_login DESC,name").map_err(failure)?;
                let rows=stmt.query_map([],|r| Ok(json!({"id":r.get::<_,String>(0)?,"email":r.get::<_,String>(1)?,"name":r.get::<_,String>(2)?,"avatar":r.get::<_,String>(3)?}))).map_err(failure)?;
                Ok(json!(rows.collect::<Result<Vec<_>,_>>().map_err(failure)?))
            }
            "adminEnrollmentStatus" => enrollment_status(&db),
            "usernameAvailable" => {
                let id = owner.ok_or("Sign in first.")?;
                let username = field(&data,"username")?;
                if !valid_username(username) {return Ok(json!(false));}
                let used = db.query_row("SELECT EXISTS(SELECT 1 FROM profile_names WHERE username=?1 AND user_id!=?2)",params![username,id],|row| row.get::<_,bool>(0)).map_err(failure)?;
                Ok(json!(!used))
            }
            "adminAudit" | "adminStats" | "adminCreate" | "adminSelfRegistration" => {
                let id=owner.ok_or("Administrator access required.")?;
                let caller=user(&db,&id)?;
                if !elevated(&session,&caller) {return Err("Administrator access required.".into());}
                if action=="adminSelfRegistration" {
                    let enabled = data["enabled"].as_bool().ok_or("Choose whether to allow admin self-registration.")?;
                    let tx = db.transaction().map_err(failure)?;
                    tx.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES('admin-self-registration',?1)", [if enabled {"on"} else {"off"}]).map_err(failure)?;
                    audit(&tx,&caller.email,if enabled {"Enabled admin self-registration"} else {"Turned off admin self-registration"},"Admin registration")?;
                    tx.commit().map_err(failure)?;
                    return enrollment_status(&db);
                }
                if action=="adminAudit" {
                    let mut statement=db.prepare("SELECT id,actor,action,subject,at FROM admin_audit ORDER BY id DESC LIMIT 200").map_err(failure)?;
                    let rows=statement.query_map([],|row|Ok(json!({"id":row.get::<_,i64>(0)?,"actor":row.get::<_,String>(1)?,"action":row.get::<_,String>(2)?,"subject":row.get::<_,String>(3)?,"at":row.get::<_,i64>(4)?}))).map_err(failure)?;
                    return Ok(json!(rows.collect::<Result<Vec<_>,_>>().map_err(failure)?));
                }
                if action=="adminStats" {
                    let people=db.query_row("SELECT count(*),count(CASE WHEN role='pro' THEN 1 END) FROM users",[],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,i64>(1)?))).map_err(failure)?;
                    let gems=db.query_row("SELECT coalesce(sum(CASE WHEN json_valid(value) THEN coalesce(json_extract(value,'$.state.state.earned_gems'),json_extract(value,'$.state.state.gems')) END),0) FROM learner_state WHERE name='guest-rewards'",[],|r|r.get::<_,i64>(0)).map_err(failure)?;
                    let mut stmt=db.prepare("SELECT coalesce(date(json_extract(j.value,'$.created_at')),'Unknown'),json_extract(j.value,'$.lesson') FROM learner_state s, json_each(CASE WHEN json_valid(s.value) THEN s.value ELSE '{}' END,'$.state.activities') j WHERE s.name='guest-learning' AND json_extract(j.value,'$.kind')='complete'").map_err(failure)?;
                    let mut days=std::collections::BTreeMap::<String,u32>::new();
                    let mut lessons=std::collections::BTreeMap::<String,u32>::new();
                    let rows=stmt.query_map([],|r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?))).map_err(failure)?;
                    for row in rows { let (day,lesson)=row.map_err(failure)?; *days.entry(day).or_default()+=1; *lessons.entry(lesson).or_default()+=1; }
                    let today=db.query_row("SELECT date('now')",[],|r|r.get::<_,String>(0)).map_err(failure)?;
                    return Ok(json!({"users":people.0,"pro":people.1,"today":days.get(&today).copied().unwrap_or(0),"gems":gems,"days":days,"lessons":lessons}));
                }
                let (_, code) = add_user(&mut db, &data, Enrollment::ByAdmin { actor: &caller.email, role: field(&data,"role")? })?;
                Ok(json!({"recoveryCode":code}))
            }
            "adminUsers" => {
                let id=owner.ok_or("Administrator access required.")?;
                let caller=user(&db,&id)?;
                if !elevated(&session,&caller) {return Err("Administrator access required.".into());}
                let mut statement=db.prepare("SELECT id FROM users ORDER BY name").map_err(failure)?;
                let ids=statement.query_map([],|r|r.get::<_,String>(0)).map_err(failure)?;
                let rows=ids.map(|row| -> Result<Value,String> {
                    let id=row.map_err(failure)?;
                    let mut record=json!(user(&db,&id)?);
                    let (last,progress)=db.query_row("SELECT last_login,(SELECT count(*) FROM json_each(CASE WHEN json_valid(s.value) THEN s.value ELSE '{}' END,'$.state.activities') j WHERE json_extract(j.value,'$.kind')='complete') FROM users u LEFT JOIN learner_state s ON s.user_id=u.id AND s.name='guest-learning' WHERE u.id=?1",[&id],|r|Ok((r.get::<_,Option<i64>>(0)?,r.get::<_,i64>(1)?))).map_err(failure)?;
                    record["last_login"]=json!(last);
                    record["progress"]=json!(progress);
                    record["locked"]=json!(locked_by_admin(&db,&id)?);
                    Ok(record)
                }).collect::<Result<Vec<_>,_>>()?;
                Ok(json!(rows))
            }
            "adminActivity" | "userMode" | "adminMode" => {
                let id=owner.ok_or("Sign in first.")?;
                let account=user(&db,&id)?;
                match action.as_str() {
                    "userMode" => set_admin_mode(&db,&mut session,false)?,
                    "adminActivity" => if elevated(&session,&account) { set_admin_mode(&db,&mut session,true)?; },
                    _ => {
                        authenticate(&db,&account.email,field(&data,"password")?,false)?;
                        if account.role!="admin" || account.must_change {return Err("Administrator access required.".into());}
                        set_admin_mode(&db,&mut session,true)?;
                        audit(&db,&account.email,"Enabled Admin mode",&account.email)?;
                    }
                }
                Ok(json!({"user":identity(&db,&session)}))
            }
            "signup" | "setupAdmin" | "registerAdmin" => {
                if owner.is_some() {return Err("Sign out before creating another account.".into());}
                let enrollment = match action.as_str() {
                    "setupAdmin" => Enrollment::FirstAdmin,
                    "registerAdmin" => Enrollment::SelfRegistration,
                    _ => Enrollment::Free,
                };
                let (account,code)=add_user(&mut db,&data,enrollment)?;
                local_sessions::revoke(&app,&db,session.owner.as_deref())?;
                db.execute("UPDATE users SET last_login=?1 WHERE id=?2",params![now(),account.id]).map_err(failure)?;
                session.owner=Some(account.id.clone());
                session.signed_until=now()+local_sessions::LIFETIME;
                db.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES('last-email',?1)",[&account.email]).map_err(failure)?;
                let warning=remember_requested(&app,&db,&account.id,&data);
                set_admin_mode(&db,&mut session,account.role=="admin")?;
                Ok(json!({"user":identity(&db,&session),"recoveryCode":code,"warning":warning}))
            }
            "signin" | "upgradeAdmin" => {
                let id=authenticate(&db,&login_id(&data)?,field(&data,"password")?,false)?;
                let account=user(&db,&id)?;
                let upgrade = action=="upgradeAdmin";
                let admin_login=upgrade || data["admin"].as_bool().unwrap_or(false);
                if admin_login && account.must_change {return Err("Sign in on the User tab and change your temporary password first.".into());}
                if !upgrade && admin_login && account.role!="admin" {
                    if !self_registration(&db)? {
                        return Err(ASK_EXISTING_ADMIN.into());
                    }
                    return Ok(json!({"upgradeRequired":true,"email":account.email}));
                }
                if upgrade || owner.is_none() {
                    let tx = db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
                    if upgrade {
                        require_self_registration(&tx)?;
                        let changed = tx.execute("UPDATE users SET role='admin' WHERE id=?1 AND role<>'admin'", [&id]).map_err(failure)?;
                        if changed > 0 {
                            audit(&tx,&account.email,"Self-upgraded to admin",&account.email)?;
                        }
                    }
                    if owner.is_none() { merge_guest(&tx, &id)?; }
                    tx.commit().map_err(failure)?;
                }
                set_admin_mode(&db,&mut session,false)?;
                local_sessions::revoke(&app,&db,session.owner.as_deref())?;
                db.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES('last-email',?1)",[&account.email]).map_err(failure)?;
                let warning=remember_requested(&app,&db,&id,&data);
                session.owner=Some(id);
                session.signed_until=now()+local_sessions::LIFETIME;
                set_admin_mode(&db,&mut session,admin_login)?;
                if admin_login {audit(&db,&account.email,"Signed in as Admin",&account.email)?;}
                Ok(json!({"user":identity(&db,&session),"warning":warning}))
            }
            "linkedAccounts" => {
                let id=owner.ok_or("Sign in first.")?;
                Ok(json!({"providers": linked_providers(&db,&id)?}))
            }
            "signout" | "signoutAll" => { set_admin_mode(&db,&mut session,false)?; local_sessions::revoke(&app,&db,session.owner.as_deref())?; session.owner=None; Ok(Value::Null) }
            "recover" => {
                let secret=password(&data,"password")?;
                let id=authenticate(&db,&login_id(&data)?,field(&data,"code")?.trim(),true)?;
                let code=random_code();
                db.execute("UPDATE users SET password_hash=?1,recovery_hash=?2,must_change=0 WHERE id=?3",params![hash(&secret)?,hash(&code)?,id]).map_err(failure)?;
                local_sessions::revoke(&app,&db,session.owner.as_deref())?;
                session.owner=Some(id);
                session.signed_until=now()+local_sessions::LIFETIME;
                set_admin_mode(&db,&mut session,false)?;
                Ok(json!({"recoveryCode":code}))
            }
            "change" | "delete" | "update" | "adminReset" | "adminRole" | "adminLock" | "adminDelete" | "adminEdit" => {
                let id=owner.ok_or("Sign in first.")?;
                let account=user(&db,&id)?;
                if action.starts_with("admin") {
                    if !elevated(&session,&account) {return Err("Administrator access required.".into());}
                    let target=field(&data,"id")?;
                    let target_user=user(&db,target)?;
                    if action=="adminEdit" {
                        let name=field(&data,"name")?.trim();
                        let email=login_id(&data)?;
                        if name.is_empty() || name.chars().count()>100 {return Err("Enter a name up to 100 characters.".into());}
                        db.execute("UPDATE users SET name=?1,email=?2 WHERE id=?3",params![name,email,target]).map_err(failure)?;
                        audit(&db,&account.email,"Edited user",&target_user.email)?;
                        return Ok(Value::Null);
                    }
                    if matches!(action.as_str(),"adminLock"|"adminDelete") {
                        let tx=db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
                        let target_user=user(&tx,target)?;
                        if action=="adminDelete" || data["locked"]==true {protect_last_admin(&tx,&target_user)?;}
                        if target==id {return Err("You cannot delete or lock the account you’re signed in with.".into());}
                        let description=match action.as_str() {
                            "adminDelete"=>{tx.execute("DELETE FROM users WHERE id=?1",[target]).map_err(failure)?; "Deleted user"},
                            _ if data["locked"]==true=>{tx.execute("INSERT OR IGNORE INTO admin_locks(user_id) VALUES(?1)",[target]).map_err(failure)?; local_sessions::revoke_account(&tx,target)?; "Locked user"},
                            _=>{tx.execute("DELETE FROM admin_locks WHERE user_id=?1",[target]).map_err(failure)?; "Unlocked user"},
                        };
                        audit(&tx,&account.email,description,&target_user.email)?;
                        tx.commit().map_err(failure)?;
                        return Ok(Value::Null);
                    }
                    if action=="adminRole" {
                        let role=field(&data,"role")?;
                        if !["free","plus","pro","admin"].contains(&role) {return Err("Choose a valid role.".into());}
                        let tx=db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
                        let target_user=user(&tx,target)?;
                        if role!="admin" {protect_last_admin(&tx,&target_user)?;}
                        if target==id {return Err("Another admin must change your role.".into());}
                        if role==target_user.role {return Ok(Value::Null);}
                        tx.execute("UPDATE users SET role=?1 WHERE id=?2",params![role,target]).map_err(failure)?;
                        audit(&tx,&account.email,if role=="admin" {"Promoted to admin"} else {"Changed role"},&target_user.email)?;
                        tx.commit().map_err(failure)?;
                        return Ok(Value::Null);
                    }
                    let code=random_code();
                    let temporary=random_code();
                    db.execute("UPDATE users SET password_hash=?1,recovery_hash=?2,must_change=1,failed_attempts=0,locked_until=0 WHERE id=?3",
                        params![hash(&temporary)?,hash(&code)?,target]).map_err(failure)?;
                    local_sessions::revoke_account(&db,&target_user.id)?;
                    audit(&db,&account.email,"Reset password",&target_user.email)?;
                    return Ok(json!({"temporary":temporary,"recoveryCode":code}));
                }
                if action=="update" {
                    let name=field(&data,"name")?.trim();
                    let avatar=field(&data,"avatar")?;
                    if name.is_empty() || name.chars().count()>100 || !crate::local_content::valid_photo(avatar,500_000) {
                        return Err("Use a name up to 100 characters and a supported avatar.".into());
                    }
                    let tx = db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
                    if let Some(username) = data["username"].as_str() {
                        if !valid_username(username) || name.chars().count() > 30 {
                            return Err("Use 3–20 letters, numbers or underscores for the username and up to 30 characters for the nickname.".into());
                        }
                        let previous: Option<(String,i64)> = tx.query_row("SELECT username,changed_at FROM profile_names WHERE user_id=?1",[&id],|r| Ok((r.get(0)?,r.get(1)?))).optional().map_err(failure)?;
                        if previous.as_ref().is_none_or(|(name,_)| !name.eq_ignore_ascii_case(username)) {
                            if previous.is_some_and(|(_,changed)| changed + 30 * 86400 > now()) {
                                return Err("You can change your username every 30 days.".into());
                            }
                            let changed = tx.execute("INSERT INTO profile_names(user_id,username,changed_at) VALUES(?1,?2,?3) ON CONFLICT(user_id) DO UPDATE SET username=excluded.username,changed_at=excluded.changed_at",params![id,username,now()]);
                            match changed {
                                Ok(_) => {}
                                Err(rusqlite::Error::SqliteFailure(error,_)) if error.code == rusqlite::ErrorCode::ConstraintViolation => return Err("That username is already taken.".into()),
                                Err(error) => return Err(failure(error)),
                            }
                        }
                    }
                    tx.execute("UPDATE users SET name=?1,avatar=?2 WHERE id=?3",params![name,avatar,id]).map_err(failure)?;
                    tx.commit().map_err(failure)?;
                    return Ok(json!(identity(&db,&session)));
                }
                if action=="delete" {
                    let current=data["current"].as_str().unwrap_or("");
                    if current.is_empty() {
                        if linked_providers(&db,&id)?.is_empty() || data["confirm"].as_str()!=Some(account.email.as_str()) {
                            return Err("Enter your password to delete this account.".into());
                        }
                    } else {
                        authenticate(&db,&account.email,current,false)?;
                    }
                    let tx=db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
                    protect_last_admin(&tx,&account)?;
                    tx.execute("DELETE FROM local_meta WHERE key LIKE 'relay-owner:%' AND value=?1",[&id]).map_err(failure)?;
                    tx.execute("DELETE FROM local_meta WHERE key=?1",[format!("linked:{id}")]).map_err(failure)?;
                    tx.execute("DELETE FROM users WHERE id=?1",[&id]).map_err(failure)?;
                    local_sessions::revoke_account(&tx,&id)?;
                    audit(&tx,&account.email,"Deleted own account",&account.email)?;
                    tx.commit().map_err(failure)?;
                    set_admin_mode(&db,&mut session,false)?;
                    local_sessions::revoke(&app,&db,Some(&id))?;
                    session.owner=None;
                    return Ok(Value::Null);
                }
                authenticate(&db,&account.email,field(&data,"current")?,false)?;
                let code=random_code();
                db.execute("UPDATE users SET password_hash=?1,recovery_hash=?2,must_change=0 WHERE id=?3",
                    params![hash(&password(&data,"password")?)?,hash(&code)?,id]).map_err(failure)?;
                let kept = local_sessions::remembered(&db);
                local_sessions::revoke(&app,&db,Some(&id))?;
                let warning = if kept && local_sessions::remember(&app,&db,&id).is_err() { Some("Password changed. This device could not save the new session.") } else { None };
                Ok(json!({"recoveryCode":code,"warning":warning}))
            }
            _=>Err("Unknown account action.".into())
        }
    }).await.map_err(failure)?;
    if broadcast && result.as_ref().is_ok_and(|value| value["upgradeRequired"] != true) {
        let _ = events.emit("local-auth-changed", ());
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn older_databases_accept_the_plus_role_after_upgrade() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch("PRAGMA foreign_keys=ON;").unwrap();
        db.execute_batch(&SCHEMA.replacen("'free','plus','pro','admin'", "'free','pro','admin'", 1)).unwrap();
        db.execute(
            "INSERT INTO users(id,name,email,password_hash,role,created_at) VALUES('u1','Learner','learner@example.test','hash','free',1)",
            [],
        )
        .unwrap();
        db.execute("INSERT INTO learner_state(user_id,name,value) VALUES('u1','progress','{}')", []).unwrap();
        assert!(db.execute("UPDATE users SET role='plus' WHERE id='u1'", []).is_err());
        allow_plus_role(&mut db).unwrap();
        db.execute("UPDATE users SET role='plus' WHERE id='u1'", []).unwrap();
        let kept: i64 = db.query_row("SELECT count(*) FROM learner_state WHERE user_id='u1'", [], |row| row.get(0)).unwrap();
        assert_eq!(kept, 1);
        db.execute("DELETE FROM users WHERE id='u1'", []).unwrap();
        let cascaded: i64 = db.query_row("SELECT count(*) FROM learner_state", [], |row| row.get(0)).unwrap();
        assert_eq!(cascaded, 0, "foreign keys still point at the rebuilt users table");
        allow_plus_role(&mut db).unwrap();
    }
    #[cfg(desktop)]
    #[test]
    fn new_profile_claims_guest_progress_in_the_same_sqlite_transaction() {
        let folder = tempfile::tempdir().unwrap();
        let file = folder.path().join("learning.sqlite3");
        let mut connection = Connection::open(&file).unwrap();
        connection.execute_batch(SCHEMA).unwrap();
        connection
            .execute(
                "INSERT INTO app_state(name,value) VALUES('guest-learning','existing progress')",
                [],
            )
            .unwrap();
        let (owner, _) = add_user(
            &mut connection,
            &json!({
                "name":"First Device User","email":"first","password":"Example password"
            }),
            Enrollment::FirstAdmin,
        )
        .unwrap();
        assert_eq!(owner.role, "admin");
        let (other, _) = add_user(
            &mut connection,
            &json!({
                "name":"Second Device User","email":"second","password":"Different password"
            }),
            Enrollment::Free,
        )
        .unwrap();
        assert_eq!(other.role, "free");
        drop(connection);
        let reopened = Connection::open(file).unwrap();
        let progress = reopened
            .query_row(
                "SELECT value FROM learner_state WHERE user_id=?1 AND name='guest-learning'",
                [owner.id],
                |row| row.get::<_, String>(0),
            )
            .unwrap();
        assert_eq!(progress, "existing progress");
        let others: i64 = reopened
            .query_row(
                "SELECT count(*) FROM learner_state WHERE user_id=?1",
                [other.id],
                |row| row.get(0),
            )
            .unwrap();
        let guests: i64 = reopened
            .query_row("SELECT count(*) FROM app_state", [], |row| row.get(0))
            .unwrap();
        assert_eq!((others, guests), (0, 0));
    }
    #[test]
    fn legacy_hash_table_is_removed_without_losing_registration_preferences() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(SCHEMA).unwrap();
        assert_eq!(self_registration(&db).unwrap(), env!("DEFAULT_ADMIN_SELF_REGISTRATION") == "true");
        db.execute_batch("CREATE TABLE admin_setup(code_hash TEXT); INSERT INTO admin_setup VALUES('legacy'); INSERT INTO local_meta VALUES('admin-self-registration','off');").unwrap();
        remove_legacy_admin_setup(&db).unwrap();
        remove_legacy_admin_setup(&db).unwrap();
        assert!(db.prepare("SELECT code_hash FROM admin_setup").is_err());
        assert!(!self_registration(&db).unwrap());
        assert_eq!(require_self_registration(&db).unwrap_err(), ASK_EXISTING_ADMIN);
    }

    #[test]
    fn self_registration_policy_does_not_block_first_or_admin_managed_accounts() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch(SCHEMA).unwrap();
        db.execute("INSERT INTO local_meta VALUES('admin-self-registration','off')", []).unwrap();
        let first = json!({"email":"first-admin","name":"First","password":"first-admin-password"});
        let next = json!({"email":"next-admin","name":"Next","password":"next-admin-password"});
        let (owner,_) = add_user(&mut db, &first, Enrollment::FirstAdmin).unwrap();
        assert_eq!(owner.role,"admin");
        assert_eq!(add_user(&mut db, &next, Enrollment::SelfRegistration).err().unwrap(),ASK_EXISTING_ADMIN);
        assert_eq!(add_user(&mut db,&next,Enrollment::ByAdmin{actor:&owner.email,role:"admin"}).unwrap().0.role,"admin");
        db.execute("UPDATE local_meta SET value='on' WHERE key='admin-self-registration'", []).unwrap();
        let another=json!({"email":"another-admin","name":"Another","password":"another-password"});
        assert_eq!(add_user(&mut db,&another,Enrollment::SelfRegistration).unwrap().0.role,"admin");
    }

    #[test]
    fn linked_sign_ins_are_remembered_once_per_provider() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(SCHEMA).unwrap();
        assert!(linked_providers(&db, "owner").unwrap().is_empty());
        remember_providers(&db, "owner", &json!({"providers":["github","unknown"]})).unwrap();
        remember_providers(&db, "owner", &json!({"providers":["google","github"]})).unwrap();
        assert_eq!(linked_providers(&db, "owner").unwrap(), ["github", "google"]);
        assert!(linked_providers(&db, "someone-else").unwrap().is_empty());
    }

    #[test]
    fn hashes_and_locks_local_accounts() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch(SCHEMA).unwrap();
        let input =
            json!({"email":"sample@test.app","name":"Sample","password":"safe-local-example"});
        let (account, code) = add_user(&mut db, &input, Enrollment::FirstAdmin).unwrap();
        let (digest, recovery): (String, String) = db
            .query_row(
                "SELECT password_hash,recovery_hash FROM users WHERE id=?1",
                [&account.id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .unwrap();
        assert!(digest.starts_with("$argon2id$"));
        assert!(verifies("safe-local-example", &digest));
        assert!(verifies(&code, &recovery));
        assert_ne!(digest, hash("safe-local-example").unwrap());
        for _ in 0..4 {
            assert!(authenticate(&db, &account.email, "bad", false)
                .unwrap_err()
                .contains("Wrong"));
        }
        assert!(authenticate(&db, &account.email, "bad", false)
            .unwrap_err()
            .contains("locked"));
        assert!(authenticate(&db, &account.email, "safe-local-example", false).is_err());
        db.execute("UPDATE users SET locked_until=1", []).unwrap();
        assert!(authenticate(&db, &account.email, "safe-local-example", false).is_ok());
    }
}
