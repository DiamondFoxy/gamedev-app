use std::{
    io::{BufRead, BufReader, Write},
    net::{Ipv4Addr, TcpListener},
    sync::Mutex,
    time::Duration,
};
use tauri::{AppHandle, Emitter, State};

const PORT: u16 = 14201;
const BASE: &str = "http://127.0.0.1:14201/auth/callback";

#[derive(Default)]
pub struct Listener(Mutex<bool>);

#[tauri::command]
pub fn start_auth_callback(app: AppHandle, state: State<'_, Listener>) -> Result<String, String> {
    let mut started = state.0.lock().map_err(|error| error.to_string())?;
    if !*started {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, PORT))
            .map_err(|_| format!("Could not open the desktop sign-in callback on port {PORT}."))?;
        let event_app = app.clone();
        std::thread::spawn(move || {
            for incoming in listener.incoming() {
                let Ok(mut stream) = incoming else { continue };
                let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
                let bytes = {
                    let mut buffered = BufReader::new(&mut stream);
                    let mut request = Vec::new();
                    let complete = std::io::Read::take(&mut buffered, 8192).read_until(b'\n', &mut request).is_ok();
                    if complete { request } else { Vec::new() }
                };
                let target = std::str::from_utf8(&bytes)
                    .ok()
                    .and_then(|line| line.strip_prefix("GET "))
                    .and_then(|line| line.split_whitespace().next())
                    .and_then(|target| target.strip_prefix("/auth/callback?"));
                let (status, body) = if let Some(query) = target {
                    let _ = event_app.emit("desktop-auth-callback", format!("{BASE}?{query}"));
                    ("200 OK", "Return to Game Dev Learning to finish signing in.")
                } else {
                    ("404 Not Found", "This is a local sign-in callback.")
                };
                let _ = write!(
                    stream,
                    "HTTP/1.1 {status}\r\nContent-Type: text/plain; charset=utf-8\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                    body.len()
                );
            }
        });
        *started = true;
    }
    Ok(BASE.into())
}

