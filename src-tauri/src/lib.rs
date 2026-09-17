use std::{
    fs,
    net::TcpStream,
    path::Path,
    process::{Child, Command, Stdio},
    sync::Mutex,
    thread,
    time::Duration,
};
use tauri::{Manager, RunEvent};

struct ServerProcess(Mutex<Option<Child>>);

fn copy_runtime(source: &Path, target: &Path) -> std::io::Result<()> {
    fs::create_dir_all(target)?;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let destination = target.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            copy_runtime(&entry.path(), &destination)?;
        } else {
            fs::copy(entry.path(), destination)?;
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .setup(|app| {
            #[cfg(not(debug_assertions))]
            {
                let resource_dir = app.path().resource_dir()?;
                let direct_runtime = resource_dir.join("desktop-runtime");
                let bundled_runtime = if direct_runtime.exists() {
                    direct_runtime
                } else {
                    resource_dir.join("_up_").join("desktop-runtime")
                };
                let runtime_dir = app.path().app_data_dir()?.join("runtime");

                if !runtime_dir.join("server.js").exists() {
                    copy_runtime(&bundled_runtime, &runtime_dir)?;
                }

                let node = runtime_dir.join(if cfg!(target_os = "windows") {
                    "node.exe"
                } else {
                    "node"
                });

                let child = Command::new(node)
                    .arg("server.js")
                    .current_dir(&runtime_dir)
                    .env("PORT", "3210")
                    .env("HOSTNAME", "127.0.0.1")
                    .stdin(Stdio::null())
                    .stdout(Stdio::null())
                    .stderr(Stdio::null())
                    .spawn()?;

                app.manage(ServerProcess(Mutex::new(Some(child))));

                let handle = app.handle().clone();
                thread::spawn(move || {
                    for _ in 0..80 {
                        if TcpStream::connect("127.0.0.1:3210").is_ok() {
                            if let Some(window) = handle.get_webview_window("main") {
                                let _ = window
                                    .navigate("http://127.0.0.1:3210/producao".parse().unwrap());
                            }
                            return;
                        }
                        thread::sleep(Duration::from_millis(125));
                    }
                });
            }

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("erro ao iniciar o aplicativo Metodo 3R");

    app.run(|handle, event| {
        if let RunEvent::Exit = event {
            if let Some(server) = handle.try_state::<ServerProcess>() {
                if let Ok(mut process) = server.0.lock() {
                    if let Some(child) = process.as_mut() {
                        let _ = child.kill();
                    }
                }
            }
        }
    });
}
