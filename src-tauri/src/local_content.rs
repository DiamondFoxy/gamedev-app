use crate::local_accounts::{admin, database, failure, now};
use base64::{engine::general_purpose::STANDARD, Engine};
use rusqlite::params;
use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

pub fn valid_photo(url: &str, limit: usize) -> bool {
    if url.is_empty() {
        return true;
    }
    let Some((header, encoded)) = url.split_once(',') else {
        return false;
    };
    [
        "data:image/webp;base64",
        "data:image/jpeg;base64",
        "data:image/png;base64",
    ]
    .contains(&header)
        && encoded.len() <= limit
        && STANDARD.decode(encoded).is_ok()
}
fn validate(value: &Value) -> Result<(), String> {
    let map = value.as_object().ok_or("Invalid content pack.")?;
    if value.to_string().len() > 16_000_000 {
        return Err("The content pack is too large.".into());
    }
    for (key, items) in map {
        if ![
            "branding",
            "app",
            "pricing",
            "paths",
            "glossary",
            "lessons",
            "questions",
            "exercises",
            "rewards",
            "themes",
        ]
        .contains(&key.as_str())
            || !items.is_object()
        {
            return Err("Unsupported content section.".into());
        }
    }
    Ok(())
}
#[tauri::command]
pub async fn local_content(
    app: AppHandle,
    action: String,
    value: Option<Value>,
) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut db=database(&app)?;
        if action=="read" {
            let (live,revision)=db.query_row("SELECT published,revision FROM local_content WHERE id=1",[],|r|Ok((r.get::<_,String>(0)?,r.get::<_,i64>(1)?))).map_err(failure)?;
            return Ok(json!({"content":serde_json::from_str::<Value>(&live).map_err(failure)?,"revision":revision}));
        }
        let actor = admin(&app,&db)?;
        let tx=db.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).map_err(failure)?;
        let (live,draft,revision)=tx.query_row("SELECT published,draft,revision FROM local_content WHERE id=1",[],|r|Ok((r.get::<_,String>(0)?,r.get::<_,Option<String>>(1)?,r.get::<_,i64>(2)?))).map_err(failure)?;
        let result=match action.as_str() {
            "editor" => {
                let mut stmt=tx.prepare("SELECT id,published_at FROM content_history ORDER BY id DESC LIMIT 30").map_err(failure)?;
                let rows=stmt.query_map([],|row|Ok(json!({"id":row.get::<_,i64>(0)?,"at":row.get::<_,i64>(1)?}))).map_err(failure)?;
                json!({"content":serde_json::from_str::<Value>(draft.as_deref().unwrap_or(&live)).map_err(failure)?,
                    "draft":draft.is_some(),"revision":revision,"history":rows.collect::<Result<Vec<_>,_>>().map_err(failure)?})
            }
            "draft" => {
                let value=value.ok_or("Missing content draft.")?;
                validate(&value)?;
                tx.execute("UPDATE local_content SET draft=?1 WHERE id=1",[value.to_string()]).map_err(failure)?;
                Value::Null
            }
            "discard" => {
                tx.execute("UPDATE local_content SET draft=NULL WHERE id=1",[]).map_err(failure)?;
                Value::Null
            }
            "publish" | "restore" => {
                let publish=if action=="publish" { draft.ok_or("There is no draft to publish.")? }
                else {
                    let wanted=value.and_then(|v|v.as_i64()).ok_or("Choose a version to restore.")?;
                    tx.query_row("SELECT content FROM content_history WHERE id=?1",[wanted],|r|r.get::<_,String>(0)).map_err(|_|"Version unavailable.")?
                };
                tx.execute("INSERT INTO content_history(content,published_at) VALUES(?1,?2)",params![live,now()]).map_err(failure)?;
                tx.execute("UPDATE local_content SET published=?1,draft=NULL,revision=revision+1 WHERE id=1",[&publish]).map_err(failure)?;
                json!({"content":serde_json::from_str::<Value>(&publish).map_err(failure)?,"revision":revision+1})
            }
            "photo" => {
                let image=value.as_ref().and_then(Value::as_str).ok_or("Choose a photo.")?;
                if !valid_photo(image,2_000_000) || image.is_empty() {return Err("Choose a smaller PNG, JPEG, or WebP photo.".into());}
                let (header,payload)=image.split_once(',').ok_or("Invalid photo.")?;
                let extension=if header.contains("webp") {"webp"} else if header.contains("jpeg") {"jpg"} else {"png"};
                let dir=app.path().app_data_dir().map_err(failure)?.join("photos");
                std::fs::create_dir_all(&dir).map_err(failure)?;
                let bytes=STANDARD.decode(payload).map_err(failure)?;
                std::fs::write(dir.join(format!("{}.{extension}",uuid::Uuid::new_v4())),bytes).map_err(failure)?;
                json!(image)
            }
            _=>return Err("Unknown content action.".into())
        };
        if action!="editor" { crate::local_accounts::audit(&tx,&actor,&action,"Content workspace")?; }
        tx.commit().map_err(failure)?;
        Ok(result)
    }).await.map_err(failure)?
}
