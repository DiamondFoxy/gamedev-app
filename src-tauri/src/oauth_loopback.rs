use std::{
    io::{BufRead, BufReader, Read, Write},
    net::{Ipv4Addr, TcpListener},
    sync::atomic::{AtomicU64, Ordering},
    time::{Duration, Instant},
};
use tauri::Emitter;

static GENERATION: AtomicU64 = AtomicU64::new(0);

#[tauri::command]
pub fn oauth_loopback(app: tauri::AppHandle, state: String) -> Result<String, String> {
    if state.len() != 43 || !state.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
        return Err("Invalid OAuth state.".into());
    }
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(|e| e.to_string())?;
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;
    let address = format!("http://{}/callback", listener.local_addr().map_err(|e| e.to_string())?);
    let generation = GENERATION.fetch_add(1, Ordering::AcqRel) + 1;
    let base = address.clone();
    std::thread::spawn(move || {
        let deadline = Instant::now() + Duration::from_secs(240);
        while Instant::now() < deadline && GENERATION.load(Ordering::Acquire) == generation {
            let Ok((mut stream, _)) = listener.accept() else {
                std::thread::sleep(Duration::from_millis(60));
                continue;
            };
            let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
            let _ = stream.set_write_timeout(Some(Duration::from_millis(500)));
            let mut line = String::new();
            if BufReader::new((&stream).take(4096)).read_line(&mut line).is_err() {
                continue;
            }
            let Some(path) = line.strip_prefix("GET ").and_then(|value| value.split_ascii_whitespace().next()) else { continue; };
            let Some(query) = path.strip_prefix("/callback?") else { continue; };
            let matches = query.split('&').any(|pair| pair.strip_prefix("oauth_state=") == Some(state.as_str()));
            if !matches {
                let _ = stream.write_all(b"HTTP/1.1 400 Bad Request\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                continue;
            }
            let message = "Return to Game Dev Learning to finish signing in.";
            let _ = write!(stream, "HTTP/1.1 200 OK\r\nContent-Type: text/plain; charset=utf-8\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{message}", message.len());
            let _ = app.emit("oauth-loopback", format!("{base}?{query}"));
            break;
        }
    });
    Ok(address)
}
