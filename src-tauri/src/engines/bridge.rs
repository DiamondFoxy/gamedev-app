//! A private channel between the desktop app and the Unity and Unreal plugins.
//!
//! The app listens on 127.0.0.1 only and writes the port and a random token to
//! `~/.gamedevlearning/engine-bridge.json`, which only the signed-in OS user can
//! read. Plugins send the token on every request. Requests that carry an
//! `Origin` header (web pages) or a foreign `Host` (DNS rebinding) are refused.

use serde::Serialize;
use serde_json::{json, Value};
use std::{
    io::{BufRead, BufReader, Read, Write},
    net::{TcpListener, TcpStream},
    path::PathBuf,
    sync::{Arc, Mutex},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

const FIRST_PORT: u16 = 47615;
const LAST_PORT: u16 = 47624;
const ENGINES: [&str; 2] = ["unity", "unreal"];

#[derive(Clone, Serialize)]
pub struct Client {
    engine: String,
    project: String,
    seen: u64,
}

#[derive(Default)]
struct State {
    port: u16,
    token: String,
    snapshot: Value,
    clients: Vec<Client>,
    checks: Vec<Value>,
}

#[derive(Clone, Default)]
pub struct Bridge(Arc<Mutex<State>>);

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

fn same(a: &[u8], b: &[u8]) -> bool {
    a.len() == b.len() && a.iter().zip(b).fold(0u8, |diff, (x, y)| diff | (x ^ y)) == 0
}

fn connection_file() -> Option<PathBuf> {
    let home = std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" })?;
    Some(
        PathBuf::from(home)
            .join(".gamedevlearning")
            .join("engine-bridge.json"),
    )
}

fn write_connection(port: u16, token: &str) -> std::io::Result<()> {
    let Some(file) = connection_file() else {
        return Ok(());
    };
    let folder = file.parent().expect("connection file has a folder");
    std::fs::create_dir_all(folder)?;
    let body = json!({ "port": port, "token": token, "app": "Game Dev Learning" }).to_string();
    let temporary = folder.join("engine-bridge.json.tmp");
    std::fs::write(&temporary, body)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(folder, std::fs::Permissions::from_mode(0o700))?;
        std::fs::set_permissions(&temporary, std::fs::Permissions::from_mode(0o600))?;
    }
    std::fs::rename(temporary, file)
}

pub struct Response {
    pub status: u16,
    pub body: Value,
}

fn reply(status: u16, body: Value) -> Response {
    Response { status, body }
}

fn query(target: &str, name: &str) -> Option<String> {
    let (_, raw) = target.split_once('?')?;
    raw.split('&').find_map(|pair| {
        let (key, value) = pair.split_once('=')?;
        (key == name).then(|| {
            let bytes = value.as_bytes();
            let mut out = Vec::with_capacity(bytes.len());
            let mut index = 0;
            while index < bytes.len() {
                match bytes[index] {
                    b'+' => out.push(b' '),
                    b'%' if index + 2 < bytes.len() => {
                        let hex = std::str::from_utf8(&bytes[index + 1..index + 3]).ok();
                        match hex.and_then(|hex| u8::from_str_radix(hex, 16).ok()) {
                            Some(value) => {
                                out.push(value);
                                index += 2;
                            }
                            None => out.push(b'%'),
                        }
                    }
                    other => out.push(other),
                }
                index += 1;
            }
            String::from_utf8_lossy(&out).chars().take(120).collect()
        })
    })
}

impl Bridge {
    /// Bind the first free port in the bridge range and serve in the background.
    pub fn start() -> Self {
        let bridge = Self::default();
        let token = format!(
            "{}{}",
            uuid::Uuid::new_v4().simple(),
            uuid::Uuid::new_v4().simple()
        );
        let listener =
            (FIRST_PORT..=LAST_PORT).find_map(|port| TcpListener::bind(("127.0.0.1", port)).ok());
        let Some(listener) = listener else {
            return bridge;
        };
        let Ok(address) = listener.local_addr() else {
            return bridge;
        };
        {
            let mut state = bridge.0.lock().expect("bridge state");
            state.port = address.port();
            state.token = token.clone();
        }
        if let Err(error) = write_connection(address.port(), &token) {
            eprintln!("Engine bridge: could not write the connection file: {error}");
        }
        let served = bridge.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                let worker = served.clone();
                std::thread::spawn(move || worker.serve(stream));
            }
        });
        bridge
    }

    fn serve(&self, mut stream: TcpStream) {
        let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
        let response = match read_request(&stream) {
            Some(request) => self.handle(&request),
            None => reply(400, json!({ "error": "Bad request." })),
        };
        let body = response.body.to_string();
        let reason = match response.status {
            200 => "OK",
            400 => "Bad Request",
            401 => "Unauthorized",
            403 => "Forbidden",
            404 => "Not Found",
            413 => "Payload Too Large",
            _ => "Error",
        };
        let _ = write!(
            stream,
            "HTTP/1.1 {} {reason}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{body}",
            response.status,
            body.len()
        );
    }

    /// Route one request. Kept separate from sockets so it can be tested.
    pub fn handle(&self, request: &Request) -> Response {
        let mut state = self.0.lock().expect("bridge state");
        let host_ok = request.header("host").is_some_and(|host| {
            host == format!("127.0.0.1:{}", state.port)
                || host == format!("localhost:{}", state.port)
        });
        if !host_ok || request.header("origin").is_some() {
            return reply(
                403,
                json!({ "error": "Only engine plugins on this computer can connect." }),
            );
        }
        let expected = format!("Bearer {}", state.token);
        let authorized = !state.token.is_empty()
            && request
                .header("authorization")
                .is_some_and(|value| same(value.as_bytes(), expected.as_bytes()));
        if !authorized {
            return reply(
                401,
                json!({ "error": "Reinstall the plugin from Engine Connect." }),
            );
        }
        let path = request.target.split('?').next().unwrap_or("");
        let engine =
            query(&request.target, "engine").filter(|engine| ENGINES.contains(&engine.as_str()));
        match (request.method.as_str(), path) {
            ("GET", "/v1/snapshot") => {
                let Some(engine) = engine else {
                    return reply(400, json!({ "error": "Unknown engine." }));
                };
                let project = query(&request.target, "project").unwrap_or_default();
                state
                    .clients
                    .retain(|client| !(client.engine == engine && client.project == project));
                state.clients.push(Client {
                    engine: engine.clone(),
                    project,
                    seen: now(),
                });
                if state.clients.len() > 16 {
                    state.clients.remove(0);
                }
                let snapshot = &state.snapshot;
                reply(
                    200,
                    json!({
                        "connected": true,
                        "app": snapshot.get("app").cloned().unwrap_or(Value::Null),
                        "learner": snapshot.get("learner").cloned().unwrap_or(Value::Null),
                        "progress": snapshot.get("progress").cloned().unwrap_or(Value::Null),
                        "task": snapshot.get("tasks").and_then(|tasks| tasks.get(&engine)).cloned().unwrap_or(Value::Null),
                    }),
                )
            }
            ("POST", "/v1/check") => {
                let Ok(body) = serde_json::from_slice::<Value>(&request.body) else {
                    return reply(400, json!({ "error": "Expected JSON." }));
                };
                let item = body["item"]
                    .as_str()
                    .filter(|item| !item.is_empty() && item.len() <= 120);
                let step = body["step"].as_u64().filter(|step| *step < 100);
                let checked = body["checked"].as_bool();
                let (Some(item), Some(step), Some(checked), Some(engine)) =
                    (item, step, checked, engine)
                else {
                    return reply(
                        400,
                        json!({ "error": "Send item, step, checked and engine." }),
                    );
                };
                if state.checks.len() >= 50 {
                    state.checks.remove(0);
                }
                state.checks.push(
                    json!({ "item": item, "engine": engine, "step": step, "checked": checked }),
                );
                reply(200, json!({ "ok": true }))
            }
            _ => reply(404, json!({ "error": "Not found." })),
        }
    }

    pub fn publish(&self, snapshot: Value) -> Result<(), String> {
        if serde_json::to_vec(&snapshot)
            .map_err(|error| error.to_string())?
            .len()
            > 512 * 1024
        {
            return Err("The engine snapshot is too large.".into());
        }
        self.0.lock().map_err(|error| error.to_string())?.snapshot = snapshot;
        Ok(())
    }

    pub fn status(&self) -> Value {
        let mut state = self.0.lock().expect("bridge state");
        let checks = std::mem::take(&mut state.checks);
        json!({ "port": state.port, "clients": state.clients, "checks": checks, "now": now() })
    }
}

pub struct Request {
    pub method: String,
    pub target: String,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl Request {
    fn header(&self, name: &str) -> Option<&str> {
        self.headers
            .iter()
            .find(|(key, _)| key == name)
            .map(|(_, value)| value.as_str())
    }
}

fn read_request(stream: &TcpStream) -> Option<Request> {
    let mut reader = BufReader::new(stream.take(16 * 1024));
    let mut line = String::new();
    reader.read_line(&mut line).ok()?;
    let mut parts = line.split_whitespace();
    let method = parts.next()?.to_owned();
    let target = parts.next()?.to_owned();
    let mut headers = Vec::new();
    loop {
        let mut header = String::new();
        if reader.read_line(&mut header).ok()? == 0 {
            return None;
        }
        let header = header.trim_end();
        if header.is_empty() {
            break;
        }
        let (key, value) = header.split_once(':')?;
        headers.push((key.trim().to_ascii_lowercase(), value.trim().to_owned()));
        if headers.len() > 40 {
            return None;
        }
    }
    let length = headers
        .iter()
        .find(|(key, _)| key == "content-length")
        .and_then(|(_, value)| value.parse::<usize>().ok())
        .unwrap_or(0);
    if length > 8 * 1024 {
        return None;
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body).ok()?;
    Some(Request {
        method,
        target,
        headers,
        body,
    })
}

#[tauri::command]
pub fn engine_bridge_publish(
    bridge: tauri::State<'_, Bridge>,
    snapshot: Value,
) -> Result<(), String> {
    bridge.publish(snapshot)
}

#[tauri::command]
pub fn engine_bridge_status(bridge: tauri::State<'_, Bridge>) -> Value {
    bridge.status()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn bridge() -> Bridge {
        let bridge = Bridge::default();
        {
            let mut state = bridge.0.lock().unwrap();
            state.port = 47615;
            state.token = "secret-token".into();
        }
        bridge
            .publish(json!({
                "learner": { "name": "Ada", "level": 3 },
                "tasks": { "unity": { "title": "Add a collider" }, "unreal": { "title": "Add collision" } }
            }))
            .unwrap();
        bridge
    }

    fn request(method: &str, target: &str, headers: &[(&str, &str)], body: &str) -> Request {
        Request {
            method: method.into(),
            target: target.into(),
            headers: headers
                .iter()
                .map(|(key, value)| (key.to_string(), value.to_string()))
                .collect(),
            body: body.as_bytes().to_vec(),
        }
    }

    const GOOD: [(&str, &str); 2] = [
        ("host", "127.0.0.1:47615"),
        ("authorization", "Bearer secret-token"),
    ];

    #[test]
    fn plugins_get_their_own_engine_task_and_are_listed() {
        let bridge = bridge();
        let response = bridge.handle(&request(
            "GET",
            "/v1/snapshot?engine=unity&project=My%20Game",
            &GOOD,
            "",
        ));
        assert_eq!(response.status, 200);
        assert_eq!(response.body["task"]["title"], "Add a collider");
        assert_eq!(response.body["learner"]["name"], "Ada");
        let status = bridge.status();
        assert_eq!(status["clients"][0]["engine"], "unity");
        assert_eq!(status["clients"][0]["project"], "My Game");
    }

    #[test]
    fn web_pages_wrong_hosts_and_missing_tokens_are_refused() {
        let bridge = bridge();
        let with_origin = [GOOD[0], GOOD[1], ("origin", "https://example.com")];
        assert_eq!(
            bridge
                .handle(&request(
                    "GET",
                    "/v1/snapshot?engine=unity",
                    &with_origin,
                    ""
                ))
                .status,
            403
        );
        let rebound = [("host", "evil.example:47615"), GOOD[1]];
        assert_eq!(
            bridge
                .handle(&request("GET", "/v1/snapshot?engine=unity", &rebound, ""))
                .status,
            403
        );
        let wrong = [GOOD[0], ("authorization", "Bearer secret-tokem")];
        assert_eq!(
            bridge
                .handle(&request("GET", "/v1/snapshot?engine=unity", &wrong, ""))
                .status,
            401
        );
        assert_eq!(
            bridge
                .handle(&request("GET", "/v1/snapshot?engine=godot", &GOOD, ""))
                .status,
            400
        );
    }

    #[test]
    fn a_plugin_request_over_a_real_socket_gets_json() {
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let port = listener.local_addr().unwrap().port();
        let bridge = bridge();
        bridge.0.lock().unwrap().port = port;
        let server = bridge.clone();
        let handle = std::thread::spawn(move || {
            let (stream, _) = listener.accept().unwrap();
            server.serve(stream);
        });
        let mut client = TcpStream::connect(("127.0.0.1", port)).unwrap();
        write!(
            client,
            "GET /v1/snapshot?engine=unreal&project=Arena HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer secret-token\r\nUser-Agent: UnrealEditor\r\n\r\n"
        )
        .unwrap();
        let mut reply = String::new();
        client.read_to_string(&mut reply).unwrap();
        handle.join().unwrap();
        assert!(reply.starts_with("HTTP/1.1 200 OK"), "{reply}");
        let body: Value = serde_json::from_str(reply.split("\r\n\r\n").nth(1).unwrap()).unwrap();
        assert_eq!(body["task"]["title"], "Add collision");
    }

    #[test]
    fn ticked_steps_reach_the_app_once() {
        let bridge = bridge();
        let ok = bridge.handle(&request(
            "POST",
            "/v1/check?engine=unreal",
            &GOOD,
            r#"{"item":"lesson-s1","step":2,"checked":true}"#,
        ));
        assert_eq!(ok.status, 200);
        let bad = bridge.handle(&request(
            "POST",
            "/v1/check?engine=unreal",
            &GOOD,
            r#"{"item":"","step":2}"#,
        ));
        assert_eq!(bad.status, 400);
        let first = bridge.status();
        assert_eq!(first["checks"].as_array().unwrap().len(), 1);
        assert_eq!(first["checks"][0]["step"], 2);
        assert_eq!(bridge.status()["checks"].as_array().unwrap().len(), 0);
    }
}
