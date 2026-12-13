use crate::{local_accounts::{admin, active, data_dir, database, failure, now},local_sessions};
use rusqlite::{params,OptionalExtension};
use serde_json::{json,Value};
use tauri::AppHandle;
use uuid::Uuid;

fn field<'a>(data:&'a Value, key:&str, max:usize, required:bool)->Result<&'a str,String>{
    let text=data[key].as_str().unwrap_or_default().trim();
    if text.chars().count()>max || (required && text.is_empty()) {return Err(format!("Check the {key} field."));}
    Ok(text)
}
fn os_version()->String {
    #[cfg(target_os="linux")]
    if let Ok(text)=std::fs::read_to_string("/etc/os-release") {
        if let Some(name)=text.lines().find_map(|line|line.strip_prefix("PRETTY_NAME=")){
            return name.trim_matches('"').chars().take(120).collect();
        }
    }
    #[cfg(target_os="windows")]
    {
        use std::os::windows::process::CommandExt;
        if let Ok(output)=std::process::Command::new("cmd.exe").args(["/d","/c","ver"]).creation_flags(0x08000000).output(){
            return String::from_utf8_lossy(&output.stdout).trim().chars().take(120).collect();
        }
    }
    std::env::consts::OS.to_owned()
}
#[tauri::command]
pub async fn local_support(app:AppHandle,action:String,data:Value)->Result<Value,String> {
    tauri::async_runtime::spawn_blocking(move||{
        let db=database(&app)?;
        db.execute_batch("CREATE TABLE IF NOT EXISTS support_tickets(
            id TEXT PRIMARY KEY, owner TEXT REFERENCES users(id) ON DELETE CASCADE,
            created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Saved locally',
            payload TEXT NOT NULL, answer TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS support_config(id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);").map_err(failure)?;
        match action.as_str(){
            "diagnostics" | "bugInfo" => {
                let mut statement=db.prepare("SELECT at,event FROM local_events ORDER BY id DESC LIMIT 50").map_err(failure)?;
                let logs=statement.query_map([],|row|Ok(format!("{} {}",row.get::<_,i64>(0)?,row.get::<_,String>(1)?))).map_err(failure)?
                    .collect::<Result<Vec<_>,_>>().map_err(failure)?;
                let details=json!({"version":app.package_info().version.to_string(),"os":os_version(),"device":std::env::consts::ARCH,"logs":logs});
                if action=="bugInfo" {return Ok(details);}
                let database_ok=db.query_row("PRAGMA quick_check(1)",[],|row|row.get::<_,String>(0)).map_err(failure)?=="ok";
                Ok(json!({"details":details,"path":data_dir(&app)?.display().to_string(),"method":local_sessions::method_label(&db),"databaseOk":database_ok}))
            }
            "config"=>{
                let value=db.query_row("SELECT value FROM support_config WHERE id=1",[],|row|row.get::<_,String>(0)).optional().map_err(failure)?;
                value.map_or(Ok(json!({})),|value|serde_json::from_str(&value).map_err(failure))
            }
            "configure"=>{
                let actor=admin(&app,&db)?;
                if !data.is_object() || data.to_string().len()>200_000 {return Err("Support settings exceed the size limit.".into());}
                db.execute("INSERT OR REPLACE INTO support_config(id,value) VALUES(1,?1)",[data.to_string()]).map_err(failure)?;
                crate::local_accounts::audit(&db,&actor,"Updated support settings","Support")?;
                Ok(Value::Null)
            }
            "create"=>{
                let id=format!("GDQ-{}",Uuid::new_v4().simple().to_string().to_uppercase());
                let owner=active(&app,&db)?;
                field(&data,"name",120,true)?;
                field(&data,"email",200,true)?;
                field(&data,"topic",140,true)?;
                field(&data,"message",5000,true)?;
                let image=data["screenshot"].as_str().unwrap_or("");
                if !crate::local_content::valid_photo(image,2_000_000) {return Err("Screenshot exceeds the size limit or is not supported.".into());}
                if data.to_string().len()>2_100_000 {return Err("Ticket exceeds the size limit.".into());}
                let at=now();
                db.execute("INSERT INTO support_tickets(id,owner,created_at,payload) VALUES(?1,?2,?3,?4)",params![id,owner,at,data.to_string()]).map_err(failure)?;
                local_sessions::event(&db,"A support ticket was saved on this device.");
                Ok(json!({"id":id,"at":at,"status":"Saved locally","payload":data,"answer":""}))
            }
            "mine" | "all"=>{
                let owner=active(&app,&db)?;
                if action=="all" {admin(&app,&db)?;}
                let mut stmt=db.prepare("SELECT id,created_at,status,payload,answer FROM support_tickets WHERE ?1 OR owner IS ?2 ORDER BY created_at DESC LIMIT 100").map_err(failure)?;
                let rows=stmt.query_map(params![action=="all",owner],|r|Ok((r.get::<_,String>(0)?,r.get::<_,i64>(1)?,r.get::<_,String>(2)?,r.get::<_,String>(3)?,r.get::<_,String>(4)?))).map_err(failure)?;
                rows.map(|row|{
                    let (id,at,status,payload,answer)=row.map_err(failure)?;
                    let payload:Value=serde_json::from_str(&payload).map_err(failure)?;
                    Ok(json!({"id":id,"at":at,"status":status,"payload":payload,"answer":answer}))
                }).collect::<Result<Vec<_>,String>>().map(|rows|json!(rows))
            }
            "handoff"=>{
                let owner=active(&app,&db)?;
                let id=field(&data,"id",64,true)?;
                db.execute("UPDATE support_tickets SET status='Opened support channel' WHERE id=?1 AND owner IS ?2 AND status<>'Resolved'",params![id,owner]).map_err(failure)?;
                Ok(Value::Null)
            }
            "answer"=>{
                let actor=admin(&app,&db)?;
                let id=field(&data,"id",64,true)?;
                let answer=field(&data,"answer",5000,false)?;
                let status=if data["resolved"].as_bool().unwrap_or(false) {"Resolved"} else {"Answered locally"};
                db.execute("UPDATE support_tickets SET answer=?1,status=?2 WHERE id=?3",params![answer,status,id]).map_err(failure)?;
                crate::local_accounts::audit(&db,&actor,status,id)?;
                Ok(Value::Null)
            }
            _=>Err("Unknown support action.".into())
        }
    }).await.map_err(failure)?
}

