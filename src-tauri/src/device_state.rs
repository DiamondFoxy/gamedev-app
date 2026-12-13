use crate::local_accounts::{active, database, failure, field, verifies, STATE_KEYS};
use argon2::Argon2;
use base64::{engine::general_purpose::STANDARD, Engine};
use chacha20poly1305::{
    aead::{Aead, Payload},
    ChaCha20Poly1305, KeyInit,
};
use rand_core::{OsRng, RngCore};
use rusqlite::{params, OptionalExtension};
use serde_json::{json, Value};
use tauri::AppHandle;

fn validate(name: &str) -> Result<(), String> {
    if STATE_KEYS.contains(&name) {
        Ok(())
    } else {
        Err("Unrecognized local state key.".into())
    }
}
#[tauri::command]
pub async fn local_state_read(
    app: AppHandle,
    name: String,
    owner: Option<String>,
) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        validate(&name)?;
        let db = database(&app)?;
        if active(&app, &db)? != owner {
            return Err("Account changed.".into());
        }
        if let Some(owner) = owner {
            db.query_row(
                "SELECT value FROM learner_state WHERE user_id=?1 AND name=?2",
                params![owner, name],
                |row| row.get(0),
            )
            .optional()
            .map_err(failure)
        } else {
            db.query_row("SELECT value FROM app_state WHERE name=?1", [name], |row| {
                row.get(0)
            })
            .optional()
            .map_err(failure)
        }
    })
    .await
    .map_err(failure)?
}
#[tauri::command]
pub async fn local_state_write(
    app: AppHandle,
    name: String,
    owner: Option<String>,
    value: Option<String>,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        validate(&name)?;
        if value.as_ref().is_some_and(|v|v.len()>8_000_000) {return Err("Local state is too large.".into());}
        let db=database(&app)?;
        if active(&app,&db)?!=owner {return Err("Account changed.".into());}
        match (owner,value) {
            (Some(id),Some(data))=>db.execute("INSERT INTO learner_state(user_id,name,value) VALUES(?1,?2,?3) ON CONFLICT(user_id,name) DO UPDATE SET value=excluded.value",params![id,name,data]),
            (Some(id),None)=>db.execute("DELETE FROM learner_state WHERE user_id=?1 AND name=?2",params![id,name]),
            (None,Some(data))=>db.execute("INSERT INTO app_state(name,value) VALUES(?1,?2) ON CONFLICT(name) DO UPDATE SET value=excluded.value",params![name,data]),
            (None,None)=>db.execute("DELETE FROM app_state WHERE name=?1",[name]),
        }.map_err(failure)?;
        Ok(())
    }).await.map_err(failure)?
}
#[tauri::command]
pub async fn local_profile_snapshot(
    app: AppHandle, owner: Option<String>,
) -> Result<std::collections::BTreeMap<String,String>,String> {
    tauri::async_runtime::spawn_blocking(move || {
        let db=database(&app)?;
        if active(&app,&db)?!=owner {return Err("Account changed.".into());}
        let sql=if owner.is_some() {"SELECT name,value FROM learner_state WHERE user_id=?1"}
          else {"SELECT name,value FROM app_state WHERE ?1 IS NULL"};
        let mut stmt=db.prepare_cached(sql).map_err(failure)?;
        let rows=stmt.query_map([owner],|row|Ok((row.get::<_,String>(0)?,row.get::<_,String>(1)?))).map_err(failure)?;
        rows.collect::<Result<_,_>>().map_err(failure)
    }).await.map_err(failure)?
}
#[tauri::command]
pub async fn local_state_batch(app:AppHandle, owner:Option<String>, values:std::collections::BTreeMap<String,Option<String>>) -> Result<(),String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut db=database(&app)?;
        if active(&app,&db)?!=owner {return Err("Account changed.".into());}
        let tx=db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
        for (name,value) in values {
            validate(&name)?;
            if value.as_ref().is_some_and(|value|value.len()>8_000_000) {return Err("Local state is too large.".into());}
            match (owner.as_deref(),value) {
                (Some(id),Some(value))=>tx.prepare_cached("INSERT INTO learner_state(user_id,name,value) VALUES(?1,?2,?3) ON CONFLICT(user_id,name) DO UPDATE SET value=excluded.value").and_then(|mut stmt|stmt.execute(params![id,name,value])),
                (Some(id),None)=>tx.prepare_cached("DELETE FROM learner_state WHERE user_id=?1 AND name=?2").and_then(|mut stmt|stmt.execute(params![id,name])),
                (None,Some(value))=>tx.prepare_cached("INSERT INTO app_state(name,value) VALUES(?1,?2) ON CONFLICT(name) DO UPDATE SET value=excluded.value").and_then(|mut stmt|stmt.execute(params![name,value])),
                (None,None)=>tx.prepare_cached("DELETE FROM app_state WHERE name=?1").and_then(|mut stmt|stmt.execute([name])),
            }.map_err(failure)?;
        }
        tx.commit().map_err(failure)
    }).await.map_err(failure)?
}
const MAGIC: &[u8] = b"GDQBACKUP-1";
fn cipher(password: &str, salt: &[u8]) -> Result<ChaCha20Poly1305, String> {
    if password.chars().count() < 8 || password.len() > 1024 {
        return Err("Enter the password that protects the backup.".into());
    }
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .map_err(failure)?;
    Ok(ChaCha20Poly1305::new((&key).into()))
}
fn encrypt(password: &str, data: &[u8]) -> Result<String, String> {
    let mut salt = [0u8; 16];
    let mut nonce = [0u8; 12];
    OsRng.fill_bytes(&mut salt);
    OsRng.fill_bytes(&mut nonce);
    let encrypted = cipher(password, &salt)?
        .encrypt(
            (&nonce).into(),
            Payload {
                msg: data,
                aad: MAGIC,
            },
        )
        .map_err(|_| "Could not encrypt the backup.")?;
    let mut packaged = MAGIC.to_vec();
    packaged.extend(salt);
    packaged.extend(nonce);
    packaged.extend(encrypted);
    Ok(STANDARD.encode(packaged))
}
fn decrypt(password: &str, backup: &str) -> Result<Vec<u8>, String> {
    if backup.len() > 55_000_000 {
        return Err("Backup exceeds the supported size.".into());
    }
    let bytes = STANDARD
        .decode(backup.trim())
        .map_err(|_| "Invalid backup format.")?;
    let contents = bytes
        .strip_prefix(MAGIC)
        .ok_or("Unsupported backup version.")?;
    if contents.len() < 44 {
        return Err("Invalid backup format.".into());
    }
    let salt = &contents[..16];
    let nonce: &[u8; 12] = contents[16..28].try_into().map_err(failure)?;
    cipher(password, salt)?
        .decrypt(
            nonce.into(),
            Payload {
                msg: &contents[28..],
                aad: MAGIC,
            },
        )
        .map_err(|_| "Wrong backup password or a damaged file.".into())
}
#[tauri::command]
pub async fn local_backup(app: AppHandle, action: String, data: Value) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut db=database(&app)?;
        let id=active(&app,&db)?.ok_or("Sign in to back up your progress.")?;
        let password=field(&data,"password")?;
        match action.as_str() {
            "export" => {
                let digest=db.query_row("SELECT password_hash FROM users WHERE id=?1",[&id],|row|row.get::<_,String>(0)).map_err(failure)?;
                if !verifies(password,&digest) {return Err("Wrong account password.".into());}
                let mut query=db.prepare("SELECT name,value FROM learner_state WHERE user_id=?1").map_err(failure)?;
                let rows=query.query_map([id],|r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?))).map_err(failure)?;
                let state=rows.collect::<Result<std::collections::BTreeMap<_,_>,_>>().map_err(failure)?;
                Ok(json!(encrypt(password,&serde_json::to_vec(&state).map_err(failure)?)?))
            }
            "restore" => {
                let bytes=decrypt(password,field(&data,"backup")?)?;
                let state:std::collections::BTreeMap<String,String>=serde_json::from_slice(&bytes).map_err(|_|"Invalid backup contents.")?;
                let tx=db.transaction().map_err(failure)?;
                for (name,value) in state {
                    validate(&name)?;
                    if value.len()>8_000_000 || serde_json::from_str::<Value>(&value).is_err() {return Err("Invalid backup state.".into());}
                    tx.execute("INSERT INTO learner_state(user_id,name,value) VALUES(?1,?2,?3) ON CONFLICT(user_id,name) DO UPDATE SET value=excluded.value",params![id,name,value]).map_err(failure)?;
                }
                tx.commit().map_err(failure)?;
                Ok(Value::Null)
            }
            _=>Err("Unknown backup action.".into())
        }
    }).await.map_err(failure)?
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn encrypted_backup_round_trips_and_rejects_wrong_password() {
        let backup = encrypt("example-password", b"private snippets").unwrap();
        assert!(!backup.contains("private snippets"));
        assert_eq!(
            decrypt("example-password", &backup).unwrap(),
            b"private snippets"
        );
        assert!(decrypt("wrong-password", &backup).is_err());
    }
}
