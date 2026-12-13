#[cfg(target_os = "linux")]
use crate::local_accounts::data_dir;
use crate::local_accounts::{failure, hash, now, random_code, verifies};
use rusqlite::{params, Connection, OptionalExtension};
use tauri::AppHandle;
use uuid::Uuid;

pub const LIFETIME: i64 = 30 * 86400;
const METHOD: &str = "session-storage-method";

pub fn init(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS sessions(
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL, expires_at INTEGER NOT NULL
    ); CREATE INDEX IF NOT EXISTS sessions_owner ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS local_events(
        id INTEGER PRIMARY KEY, at INTEGER NOT NULL, event TEXT NOT NULL
    );")
}
pub fn event(db: &Connection, event: &'static str) {
    if db.execute("INSERT INTO local_events(at,event) VALUES(?1,?2)",params![now(),event]).is_ok() {
        let _ = db.execute("DELETE FROM local_events WHERE id NOT IN (SELECT id FROM local_events ORDER BY id DESC LIMIT 50)", []);
    }
    eprintln!("[offline] {event}");
}

#[cfg(any(target_os="windows",target_os="linux",target_os="macos"))]
fn keyring_entry(app: &AppHandle, name: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(&app.config().identifier,name).map_err(failure)
}
#[cfg(target_os="windows")]
const OS_STORE: &str = "Windows Credential Manager";
#[cfg(target_os="linux")]
const OS_STORE: &str = "Secret Service";
#[cfg(target_os="android")]
const OS_STORE: &str = "Android Keystore";
#[cfg(target_os="macos")]
const OS_STORE: &str = "System Keychain";
#[cfg(target_os="ios")]
const OS_STORE: &str = "Unavailable";
#[cfg(target_os="linux")]
const FALLBACK: &str = "Encrypted device file";

fn os_write(app: &AppHandle, value: &str) -> Result<(), String> {
    #[cfg(any(target_os="windows",target_os="linux",target_os="macos"))]
    { keyring_entry(app, "remembered-session")?.set_password(value).map_err(failure) }
    #[cfg(target_os="android")]
    { tauri_plugin_mobile_billing::local_session(app, "set", Some(value)).map(|_| ()) }
    #[cfg(target_os="ios")]
    { let _ = (app,value); Err("Secure storage is unavailable.".into()) }
}
fn os_read(app: &AppHandle) -> Result<Option<String>, String> {
    #[cfg(any(target_os="windows",target_os="linux",target_os="macos"))]
    { match keyring_entry(app,"remembered-session")?.get_password() {
        Ok(token) => Ok(Some(token)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(failure(error)),
    }}
    #[cfg(target_os="android")]
    { tauri_plugin_mobile_billing::local_session(app,"get",None) }
    #[cfg(target_os="ios")]
    { let _=app; Ok(None) }
}
fn erase_os(app: &AppHandle) -> Result<(), String> {
    #[cfg(any(target_os="windows",target_os="linux",target_os="macos"))]
    { match keyring_entry(app,"remembered-session")?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(failure(error)),
    }}
    #[cfg(target_os="android")]
    { tauri_plugin_mobile_billing::local_session(app,"delete",None).map(|_| ()) }
    #[cfg(target_os="ios")]
    { let _=app; Ok(()) }
}

#[cfg(any(target_os="linux",test))]
mod fallback {
    use super::*;
    use chacha20poly1305::{aead::{Aead,Payload},ChaCha20Poly1305,KeyInit};
    use rand_core::{OsRng,RngCore};
    use std::{fs, io::{Read,Write},path::Path};
    #[cfg(unix)]
    use std::os::unix::fs::{MetadataExt,OpenOptionsExt};

    const LABEL: &[u8] = b"game-learning-session-v1";
    fn open_private(path: &Path) -> Result<fs::File,String> {
        let info=fs::symlink_metadata(path).map_err(failure)?;
        if !info.is_file() {return Err("Secure session file is not a regular file.".into());}
        #[cfg(unix)]
        if info.mode() & 0o777 != 0o600 { return Err("Secure session file permissions must be 0600.".into()); }
        fs::File::open(path).map_err(failure)
    }
    fn create_private(path: &Path) -> std::io::Result<fs::File> {
        let mut options=fs::OpenOptions::new();
        options.write(true).create_new(true);
        #[cfg(unix)]
        options.mode(0o600);
        options.open(path)
    }
    fn cipher(dir:&Path, create:bool) -> Result<ChaCha20Poly1305,String> {
        let path=dir.join("session-device.key");
        if create && !path.exists() {
            let mut bytes=[0u8;32];
            OsRng.fill_bytes(&mut bytes);
            match create_private(&path) {
                Ok(mut file) => { file.write_all(&bytes).map_err(failure)?; file.sync_all().map_err(failure)?; }
                Err(error) if error.kind()==std::io::ErrorKind::AlreadyExists=>{},
                Err(error)=>return Err(failure(error)),
            }
        }
        let mut key=[0u8;32];
        let mut file=open_private(&path)?;
        file.read_exact(&mut key).map_err(failure)?;
        if file.metadata().map_err(failure)?.len()!=32 {return Err("Invalid session device key.".into());}
        Ok(ChaCha20Poly1305::new((&key).into()))
    }
    pub fn write(dir:&Path,token:&str) -> Result<(),String> {
        let cipher=cipher(dir,true)?;
        let mut nonce=[0u8;12];
        OsRng.fill_bytes(&mut nonce);
        let encrypted=cipher.encrypt((&nonce).into(),Payload{msg:token.as_bytes(),aad:LABEL}).map_err(|_|"Could not encrypt local session.")?;
        let temp=dir.join(format!("session-{}.tmp",Uuid::new_v4()));
        let result=(|| -> Result<(),String> {
            let mut file=create_private(&temp).map_err(failure)?;
            file.write_all(&nonce).map_err(failure)?;
            file.write_all(&encrypted).map_err(failure)?;
            file.sync_all().map_err(failure)?;
            fs::rename(&temp,dir.join("session.enc")).map_err(failure)
        })();
        if result.is_err() { let _=fs::remove_file(&temp); }
        result
    }
    pub fn read(dir:&Path) -> Result<Option<String>,String> {
        let path=dir.join("session.enc");
        if !path.exists(){return Ok(None);}
        let mut bytes=Vec::new();
        open_private(&path)?.take(1024).read_to_end(&mut bytes).map_err(failure)?;
        let nonce:&[u8;12]=bytes.get(..12).ok_or("Invalid session file.")?.try_into().map_err(failure)?;
        let token=cipher(dir,false)?.decrypt(nonce.into(),Payload{msg:&bytes[12..],aad:LABEL}).map_err(|_|"Could not decrypt local session.")?;
        String::from_utf8(token).map(Some).map_err(failure)
    }
    #[cfg(target_os="linux")]
    pub fn erase(dir:&Path)->Result<(),String> {
        match fs::remove_file(dir.join("session.enc")) {
            Ok(())=>Ok(()),
            Err(error) if error.kind()==std::io::ErrorKind::NotFound=>Ok(()),
            Err(error)=>Err(failure(error)),
        }
    }
}

fn method(db:&Connection)->Result<Option<String>,String> {
    db.query_row("SELECT value FROM local_meta WHERE key=?1",[METHOD],|row|row.get(0)).optional().map_err(failure)
}
pub fn method_label(db:&Connection)->String {
    method(db).ok().flatten().unwrap_or_else(|| "No saved session".into())
}
fn insert(db: &Connection, owner: &str, stamp: i64) -> Result<String,String> {
    let id=Uuid::new_v4().to_string();
    let token=random_code();
    db.execute("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?1,?2,?3,?4)",params![id,owner,hash(&token)?,stamp+LIFETIME]).map_err(failure)?;
    Ok(format!("{id}.{token}"))
}
fn verify(db:&Connection,value:&str,stamp:i64)->Result<Option<String>,String> {
    let Some((id,token))=value.split_once('.') else {return Ok(None)};
    if Uuid::parse_str(id).is_err() || token.len()!=32 {return Ok(None);}
    let row=db.query_row("SELECT user_id,token_hash FROM sessions WHERE id=?1 AND expires_at>?2",params![id,stamp],|row|Ok((row.get::<_,String>(0)?,row.get::<_,String>(1)?))).optional().map_err(failure)?;
    Ok(row.filter(|(_,digest)| verifies(token,digest)).map(|(owner,_)|owner))
}
pub fn remember(app:&AppHandle,db:&Connection,owner:&str)->Result<(),String> {
    let token=insert(db,owner,now())?;
    let result=(|| {
        let name=match os_write(app,&token) {
            Ok(())=>{
                #[cfg(target_os="linux")]
                fallback::erase(&data_dir(app)?)?;
                OS_STORE
            },
            Err(error)=>{
                #[cfg(target_os="linux")]
                { let _=error; event(db,"Secret Service unavailable; using encrypted device session storage."); fallback::write(&data_dir(app)?,&token)?; FALLBACK }
                #[cfg(not(target_os="linux"))]
                { return Err(error); }
            }
        };
        db.execute("INSERT OR REPLACE INTO local_meta(key,value) VALUES(?1,?2)",params![METHOD,name]).map_err(failure)?;
        event(db,match name {
            "Encrypted device file"=>"Session saved in encrypted device file.",
            "Secret Service"=>"Session saved in Secret Service.",
            "Android Keystore"=>"Session saved in Android Keystore.",
            _=>"Session saved in the operating system credential store.",
        });
        Ok(())
    })();
    if result.is_err() {
        let _=db.execute("DELETE FROM sessions WHERE user_id=?1",[owner]);
        event(db,"Could not save a persistent local session.");
    }
    result
}
fn migrate_legacy(app: &AppHandle, db: &Connection) -> Result<Option<String>, String> {
    let row = db.query_row(
        "SELECT x.value,y.value FROM local_meta x, local_meta y WHERE x.key='remembered-user' AND y.key='remembered-hash' AND EXISTS(SELECT 1 FROM users WHERE id=x.value)",
        [], |row| Ok((row.get::<_,String>(0)?,row.get::<_,String>(1)?)),
    ).optional().map_err(failure)?;
    let Some((owner,digest))=row else { return Ok(None); };
    #[cfg(any(target_os="windows",target_os="linux",target_os="macos"))]
    let token = keyring_entry(app,"remembered-session-040")?.get_password().ok();
    #[cfg(any(target_os="android",target_os="ios"))]
    let token = os_read(app)?;
    if token.is_some_and(|value| verifies(&value,&digest)) {
        remember(app,db,&owner)?;
        #[cfg(any(target_os="windows",target_os="linux",target_os="macos"))]
        if let Ok(entry)=keyring_entry(app,"remembered-session-040") {let _=entry.delete_credential();}
        db.execute("DELETE FROM local_meta WHERE key IN ('remembered-user','remembered-hash')",[]).map_err(failure)?;
        return Ok(Some(owner));
    }
    Ok(None)
}
pub fn restore(app:&AppHandle,db:&Connection)->Result<Option<String>,String> {
    db.execute("DELETE FROM sessions WHERE expires_at<=?1",[now()]).map_err(failure)?;
    let Some(name)=method(db)? else {return migrate_legacy(app,db);};
    #[cfg(target_os="linux")]
    let token=if name==FALLBACK {fallback::read(&data_dir(app)?)?} else {os_read(app)?};
    #[cfg(not(target_os="linux"))]
    let token={let _=name;os_read(app)?};
    let owner=match token {Some(token)=>verify(db,&token,now())?,None=>None};
    if owner.is_some(){event(db,"Restored a valid saved session.");}
    else {revoke(app,db,None)?;event(db,"Saved session absent, expired, or invalid.");}
    Ok(owner)
}
pub fn revoke(app:&AppHandle,db:&Connection,owner:Option<&str>)->Result<(),String> {
    if let Some(owner)=owner {
        db.execute("DELETE FROM sessions WHERE user_id=?1",[owner]).map_err(failure)?;
    } else {
        db.execute("DELETE FROM sessions",[]).map_err(failure)?;
    }
    let previous=method(db)?;
    db.execute("DELETE FROM local_meta WHERE key IN (?1,'remembered-user','remembered-hash')",[METHOD]).map_err(failure)?;
    if previous.as_deref()==Some(OS_STORE) && erase_os(app).is_err() {
        event(db,"Credential store could not be cleared; the database session was revoked.");
    }
    #[cfg(target_os="linux")]
    if fallback::erase(&data_dir(app)?).is_err() {
        event(db,"Encrypted session file could not be removed; the database session was revoked.");
    }
    Ok(())
}
pub fn revoke_account(db:&Connection,owner:&str)->Result<(),String> {
    db.execute("DELETE FROM sessions WHERE user_id=?1",[owner]).map_err(failure)?;
    Ok(())
}
pub fn remembered(db:&Connection)->bool { method(db).ok().flatten().is_some() }
pub fn is_current(db:&Connection,owner:&str)->Result<bool,String> {
    if method(db)?.is_none() {return Ok(true);}
    db.query_row("SELECT EXISTS(SELECT 1 FROM sessions WHERE user_id=?1 AND expires_at>?2)",params![owner,now()],|row|row.get(0)).map_err(failure)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn persists_through_reopen_expires_and_can_be_revoked() {
        let folder=tempfile::tempdir().unwrap();
        let path=folder.path().join("accounts.sqlite");
        let db=Connection::open(&path).unwrap();
        db.execute_batch("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES ('owner');").unwrap();
        init(&db).unwrap();
        assert!(verify(&db,"",100).unwrap().is_none());
        let token=insert(&db,"owner",100).unwrap();
        fallback::write(folder.path(),&token).unwrap();
        let stored=std::fs::read(folder.path().join("session.enc")).unwrap();
        assert!(!stored.windows(token.len()).any(|window|window==token.as_bytes()));
        drop(db);
        let db=Connection::open(path).unwrap();
        let recovered=fallback::read(folder.path()).unwrap().unwrap();
        assert_eq!(verify(&db,&recovered,101).unwrap(),Some("owner".into()));
        assert!(verify(&db,&recovered,100+LIFETIME).unwrap().is_none());
        revoke_account(&db,"owner").unwrap();
        assert!(verify(&db,&recovered,101).unwrap().is_none());
    }
}
