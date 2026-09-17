use std::{
    ffi::OsStr,
    fs::{self, File, OpenOptions},
    io::Write,
    net::TcpStream,
    path::Path,
    process::{Child, Command, Stdio},
    sync::Mutex,
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tauri::{Manager, RunEvent};

struct ServerProcess(Mutex<Option<Child>>);

const RUNTIME_VERSION_FILE: &str = ".metodo3r-runtime-version";
const SERVER_ERROR_LOG_FILE: &str = "server-errors.log";
const MAX_SERVER_ERROR_LOG_BYTES: u64 = 5 * 1024 * 1024;

fn open_server_error_log(app_data_dir: &Path) -> std::io::Result<File> {
    let log_dir = app_data_dir.join("logs");
    fs::create_dir_all(&log_dir)?;

    let log_path = log_dir.join(SERVER_ERROR_LOG_FILE);
    if fs::metadata(&log_path)
        .map(|metadata| metadata.len() >= MAX_SERVER_ERROR_LOG_BYTES)
        .unwrap_or(false)
    {
        let timestamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis();
        let archive_path = log_dir.join(format!(
            "server-errors-{timestamp}-{}.log",
            std::process::id()
        ));
        fs::rename(&log_path, archive_path)?;
    }

    let mut log = OpenOptions::new()
        .create(true)
        .append(true)
        .open(log_path)?;
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    writeln!(log, "[{timestamp}] Metodo 3R server stderr capture started")?;
    Ok(log)
}

fn copy_runtime(source: &Path, target: &Path, preserve_user_data: bool) -> std::io::Result<()> {
    fs::create_dir_all(target)?;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let destination = target.join(entry.file_name());
        let preserve_production = preserve_user_data
            && entry.file_name() == OsStr::new("producao")
            && source.file_name() == Some(OsStr::new("piloto-metodo3r"));
        let preserve_calendar = preserve_user_data
            && entry.file_name() == OsStr::new("13-calendario-lancamento-30-dias.json")
            && source.file_name() == Some(OsStr::new("conteudo-cassia"));
        if (preserve_production || preserve_calendar) && destination.exists() {
            continue;
        }
        if entry.file_type()?.is_dir() {
            copy_runtime(&entry.path(), &destination, preserve_user_data)?;
        } else {
            fs::copy(entry.path(), destination)?;
        }
    }
    Ok(())
}

fn sync_runtime(source: &Path, target: &Path, version: &str) -> std::io::Result<()> {
    let version_file = target.join(RUNTIME_VERSION_FILE);
    let installed_version = fs::read_to_string(&version_file).ok();
    if target.join("server.js").exists() && installed_version.as_deref() == Some(version) {
        return Ok(());
    }

    let preserve_user_data = target.join("Avatar_videos").exists();
    copy_runtime(source, target, preserve_user_data)?;
    fs::write(version_file, version)?;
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
                let app_data_dir = app.path().app_data_dir()?;
                let runtime_dir = app_data_dir.join("runtime");

                sync_runtime(&bundled_runtime, &runtime_dir, env!("CARGO_PKG_VERSION"))?;
                let server_error_log = open_server_error_log(&app_data_dir)?;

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
                    .stderr(Stdio::from(server_error_log))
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

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        path::PathBuf,
        time::{SystemTime, UNIX_EPOCH},
    };

    struct TestDirectory(PathBuf);

    impl TestDirectory {
        fn new() -> Self {
            let unique = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .expect("clock should be after unix epoch")
                .as_nanos();
            let path = std::env::temp_dir().join(format!(
                "metodo3r-runtime-sync-{}-{unique}",
                std::process::id()
            ));
            fs::create_dir_all(&path).expect("test directory should be created");
            Self(path)
        }
    }

    impl Drop for TestDirectory {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn runtime_upgrade_refreshes_code_without_overwriting_user_data() {
        let temp = TestDirectory::new();
        let source = temp.0.join("bundle");
        let target = temp.0.join("app-data/runtime");
        let source_production = source.join("Avatar_videos/piloto-metodo3r/producao");
        let target_production = target.join("Avatar_videos/piloto-metodo3r/producao");
        let source_content = source.join("Avatar_videos/piloto-metodo3r/conteudo-cassia");
        let target_content = target.join("Avatar_videos/piloto-metodo3r/conteudo-cassia");

        fs::create_dir_all(&source_production).unwrap();
        fs::create_dir_all(&target_production).unwrap();
        fs::create_dir_all(&source_content).unwrap();
        fs::create_dir_all(&target_content).unwrap();
        fs::write(source.join("server.js"), "new application code").unwrap();
        fs::write(source_production.join("item.json"), "bundle default").unwrap();
        fs::write(target_production.join("item.json"), "user-approved data").unwrap();
        fs::write(
            source_content.join("13-calendario-lancamento-30-dias.json"),
            "bundle calendar",
        )
        .unwrap();
        fs::write(
            target_content.join("13-calendario-lancamento-30-dias.json"),
            "user calendar",
        )
        .unwrap();
        fs::write(target.join("server.js"), "old application code").unwrap();
        fs::write(target.join(RUNTIME_VERSION_FILE), "1.0.1").unwrap();

        sync_runtime(&source, &target, "1.0.2").unwrap();

        assert_eq!(
            fs::read_to_string(target.join("server.js")).unwrap(),
            "new application code"
        );
        assert_eq!(
            fs::read_to_string(target_production.join("item.json")).unwrap(),
            "user-approved data"
        );
        assert_eq!(
            fs::read_to_string(target_content.join("13-calendario-lancamento-30-dias.json"))
                .unwrap(),
            "user calendar"
        );
        assert_eq!(
            fs::read_to_string(target.join(RUNTIME_VERSION_FILE)).unwrap(),
            "1.0.2"
        );
    }

    #[test]
    fn server_error_log_is_created_under_app_data_and_appended() {
        let directory = TestDirectory::new();
        let log_path = directory.0.join("logs").join(SERVER_ERROR_LOG_FILE);

        let mut first_run = open_server_error_log(&directory.0).unwrap();
        writeln!(first_run, "first captured error").unwrap();
        drop(first_run);

        let mut second_run = open_server_error_log(&directory.0).unwrap();
        writeln!(second_run, "second captured error").unwrap();
        drop(second_run);

        let contents = fs::read_to_string(log_path).unwrap();
        assert!(contents.contains("first captured error"));
        assert!(contents.contains("second captured error"));
        assert_eq!(contents.matches("stderr capture started").count(), 2);
    }
}
