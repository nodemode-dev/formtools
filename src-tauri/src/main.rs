#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::Duration;

use tauri::{Emitter, Manager, RunEvent, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_dialog::DialogExt;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

mod desk;
#[cfg(target_os = "linux")]
mod desktop_entry;
mod engine_start;
mod files;
mod osint;
mod packaged;
mod reveal;
#[cfg(target_os = "linux")]
mod system_wayland;
mod text_edit;
mod titlebar;
mod traffic_lights;
mod ui_scale;
#[cfg(windows)]
mod win_job;
mod window_state;
mod window_store;

const FALLBACK_SIZE: (f64, f64) = (1280.0, 820.0);
const MIN_SIZE: (f64, f64) = (980.0, 640.0);
const SCREEN_FRACTION: f64 = 0.9;
const DEV_ENGINE: &str = "http://127.0.0.1:8360";
const OPEN_EVENT: &str = "open-paths";
const TOOL_EVENT: &str = "open-tool";
#[cfg(target_os = "linux")]
const DESKTOP: desktop_entry::Spec = desktop_entry::Spec {
    id: "ai.nodemode.formtools",
    name: "FormTools",
    comment: "Viewers for almost any file, batch image tools, 3D viewing and desktop utilities in one window.",
    categories: "Graphics;Viewer;Utility;",
};

#[cfg(target_os = "linux")]
#[tauri::command]
fn desktop_entry_status(app: tauri::AppHandle, state: tauri::State<'_, desktop_entry::DesktopEntry>) -> desktop_entry::Status {
    desktop_entry::status(&app, &state, &DESKTOP)
}

#[cfg(target_os = "linux")]
#[tauri::command]
fn desktop_entry_set(app: tauri::AppHandle, on: bool) -> Result<desktop_entry::Outcome, String> {
    desktop_entry::set_enabled(&app, &DESKTOP, on)
}

#[cfg(not(target_os = "linux"))]
#[tauri::command]
fn desktop_entry_status() -> serde_json::Value {
    serde_json::json!({ "outcome": "none", "appimage": false, "enabled": false, "path": "" })
}

#[cfg(not(target_os = "linux"))]
#[tauri::command]
fn desktop_entry_set(on: bool) -> serde_json::Value {
    let _ = on;
    serde_json::json!({ "outcome": "none", "appimage": false, "enabled": false, "path": "" })
}

struct Backend(Mutex<Option<Child>>);

enum Pending {
    Paths(Vec<String>),
    Tool(String, Vec<String>),
}

#[derive(Default)]
struct Opens {
    ready: bool,
    queue: Vec<Pending>,
}

struct Launch {
    tool: Option<String>,
    paths: Vec<String>,
}

struct OpenQueue(Mutex<Opens>);

fn dev_engine_url() -> Option<String> {
    if !cfg!(debug_assertions) {
        return None;
    }
    let value = std::env::var("FORMTOOLS_DEV_URL").ok()?;
    let value = value.trim();
    if value.is_empty() {
        return None;
    }
    if value.starts_with("http://127.0.0.1:") || value.starts_with("http://localhost:") {
        Some(value.trim_end_matches('/').to_string())
    } else {
        Some(DEV_ENGINE.to_string())
    }
}

fn kill_backend(handle: &tauri::AppHandle) {
    let state = handle.state::<Backend>();
    let child = state.0.lock().ok().and_then(|mut slot| slot.take());
    if let Some(mut child) = child {
        #[cfg(unix)]
        {
            let pid = child.id().to_string();
            let signal = |sig: &str| {
                std::process::Command::new("kill")
                    .args([sig, pid.as_str()])
                    .stdout(std::process::Stdio::null())
                    .stderr(std::process::Stdio::null())
                    .status()
                    .is_ok_and(|s| s.success())
            };
            if signal("-TERM") {
                for _ in 0..30 {
                    std::thread::sleep(Duration::from_millis(50));
                    if matches!(child.try_wait(), Ok(Some(_))) {
                        return;
                    }
                }
            }
        }
        #[cfg(windows)]
        win_job::end();
        let _ = child.kill();
        let _ = child.wait();
    }
}

fn close_splash(handle: &tauri::AppHandle) {
    if let Some(splash) = handle.get_webview_window("splash") {
        let _ = splash.close();
    }
}

fn show_main_window(handle: &tauri::AppHandle) {
    if let Some(window) = handle.get_webview_window("main").or_else(|| handle.get_webview_window("splash")) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn emit_pending(handle: &tauri::AppHandle, item: Pending) {
    match item {
        Pending::Paths(paths) => {
            let _ = handle.emit(OPEN_EVENT, paths);
        }
        Pending::Tool(tool, paths) => {
            let _ = handle.emit(TOOL_EVENT, serde_json::json!({ "tool": tool, "paths": paths }));
        }
    }
}

fn open_launch(handle: &tauri::AppHandle, launch: Launch) {
    let item = match launch.tool {
        Some(tool) => Pending::Tool(tool, launch.paths),
        None if launch.paths.is_empty() => return,
        None => Pending::Paths(launch.paths),
    };
    let send = match handle.state::<OpenQueue>().0.lock() {
        Ok(mut opens) => {
            if opens.ready {
                Some(item)
            } else {
                match (opens.queue.last_mut(), item) {
                    (Some(Pending::Paths(held)), Pending::Paths(more)) => held.extend(more),
                    (_, item) => opens.queue.push(item),
                }
                None
            }
        }
        Err(_) => None,
    };
    if let Some(item) = send {
        emit_pending(handle, item);
        show_main_window(handle);
    }
}

fn page_loaded(handle: &tauri::AppHandle) {
    let handle = handle.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(800));
        let queue = match handle.state::<OpenQueue>().0.lock() {
            Ok(mut opens) => {
                opens.ready = true;
                std::mem::take(&mut opens.queue)
            }
            Err(_) => return,
        };
        for item in queue {
            emit_pending(&handle, item);
        }
    });
}

fn launch_from_args(args: &[String], cwd: Option<&str>) -> Launch {
    let mut tool: Option<String> = None;
    let mut names: Vec<&String> = Vec::new();
    let mut literal = false;
    let mut rest = args.iter().skip(1);
    while let Some(arg) = rest.next() {
        if literal {
            names.push(arg);
        } else if arg == "--" {
            literal = true;
        } else if arg == "--tool" {
            tool = rest.next().cloned();
        } else if let Some(value) = arg.strip_prefix("--tool=") {
            tool = Some(value.to_string());
        } else if !arg.starts_with('-') {
            names.push(arg);
        }
    }
    let tool = tool.map(|value| value.trim().to_lowercase()).filter(|value| osint::TOOLS.contains(&value.as_str()));
    let base = cwd.map(std::path::PathBuf::from).or_else(|| std::env::current_dir().ok());
    let paths = names
        .into_iter()
        .filter_map(|name| {
            let path = std::path::PathBuf::from(name);
            let full = match &base {
                Some(dir) if path.is_relative() => dir.join(path),
                _ => path,
            };
            full.exists().then(|| full.to_string_lossy().into_owned())
        })
        .collect();
    Launch { tool, paths }
}

fn forward_lines<R: std::io::Read + Send + 'static>(stream: R, tx: tauri::async_runtime::Sender<String>) {
    std::thread::spawn(move || {
        for line in BufReader::new(stream).split(b'\n') {
            let Ok(bytes) = line else { break };
            let _ = tx.blocking_send(String::from_utf8_lossy(&bytes).into_owned());
        }
    });
}

fn start_engine(program: &std::path::Path) -> std::io::Result<(Child, tauri::async_runtime::Receiver<String>)> {
    let mut command = Command::new(program);
    command
        .env("FORMTOOLS_PORT", "0")
        .env("FORMTOOLS_WINDOW_KEY_STDOUT", "1")
        .env(engine_start::SHELL_ENV, std::process::id().to_string())
        .env("PYTHONUNBUFFERED", "1")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    if let Some(folder) = program.parent() {
        command.current_dir(folder);
    }
    #[cfg(windows)]
    command.creation_flags(CREATE_NO_WINDOW);
    let mut child = command.spawn()?;
    #[cfg(windows)]
    win_job::hold(&child);
    let (tx, rx) = tauri::async_runtime::channel::<String>(64);
    if let Some(stdout) = child.stdout.take() {
        forward_lines(stdout, tx.clone());
    }
    if let Some(stderr) = child.stderr.take() {
        forward_lines(stderr, tx);
    }
    Ok((child, rx))
}

async fn read_port(
    mut rx: tauri::async_runtime::Receiver<String>,
    tail: &mut engine_start::Tail,
) -> Result<(u16, Option<String>), engine_start::Failure> {
    let pattern = regex::Regex::new(r"http://127\.0\.0\.1:(\d+)").unwrap();
    let key_pattern = regex::Regex::new(r"formtools-window-key: ([A-Za-z0-9_-]{32,})").unwrap();
    let mut key: Option<String> = None;
    let mut port: Option<u16> = None;
    let mut waiting = engine_start::Wait::Address;
    let (tick, mut timer) = tauri::async_runtime::channel::<()>(1);
    std::thread::spawn(move || {
        std::thread::sleep(engine_start::Wait::Address.limit());
        let _ = tick.blocking_send(());
    });
    loop {
        let next: Result<Option<String>, ()> = std::future::poll_fn(|cx| match timer.poll_recv(cx) {
            std::task::Poll::Ready(_) => std::task::Poll::Ready(Err(())),
            std::task::Poll::Pending => rx.poll_recv(cx).map(Ok),
        })
        .await;
        let text = match next {
            Err(()) => return Err(engine_start::Failure::TimedOut(waiting)),
            Ok(None) => return Err(engine_start::Failure::Stopped(None)),
            Ok(Some(text)) => text,
        };
        tail.push(&text);
        if key.is_none() {
            key = key_pattern.captures(&text).map(|found| found[1].to_string());
        }
        if port.is_none() {
            port = pattern.captures(&text).and_then(|found| found[1].parse::<u16>().ok());
            if port.is_some() && key.is_none() {
                let (key_tick, key_timer) = tauri::async_runtime::channel::<()>(1);
                std::thread::spawn(move || {
                    std::thread::sleep(engine_start::Wait::Key.limit());
                    let _ = key_tick.blocking_send(());
                });
                timer = key_timer;
                waiting = engine_start::Wait::Key;
            }
        }
        if let (Some(found), true) = (port, key.is_some()) {
            tauri::async_runtime::spawn(async move { while rx.recv().await.is_some() {} });
            return Ok((found, key));
        }
    }
}

fn open_main(handle: &tauri::AppHandle, url: &str, key: Option<&str>) -> bool {
    let Ok(parsed) = url.parse() else { return false };
    let place = window_state::load(handle);
    let (width, height) = if place.width > 0.0 {
        (place.width, place.height)
    } else {
        handle
            .primary_monitor()
            .ok()
            .flatten()
            .map(|monitor| {
                let logical = monitor.size().to_logical::<f64>(monitor.scale_factor());
                (logical.width * SCREEN_FRACTION, logical.height * SCREEN_FRACTION)
            })
            .unwrap_or(FALLBACK_SIZE)
    };
    let builder = WebviewWindowBuilder::new(handle, "main", WebviewUrl::External(parsed))
        .title("FormTools")
        .initialization_script(window_store::script(handle, url))
        .visible(reveal::BUILD_VISIBLE)
        .background_color(reveal::BACKGROUND)
        .inner_size(width, height)
        .min_inner_size(MIN_SIZE.0, MIN_SIZE.1);
    let builder = if place.width > 0.0 {
        builder.position(place.x, place.y)
    } else {
        builder.center()
    };
    let builder = match key {
        Some(value) => builder.initialization_script(format!(
            "if (window.location.origin === {url:?}) {{ window.__FORMTOOLS_WINDOW_KEY = {value:?}; }}"
        )),
        None => builder,
    };
    #[cfg(target_os = "macos")]
    let builder = builder.title_bar_style(tauri::TitleBarStyle::Overlay).hidden_title(true);
    #[cfg(not(target_os = "macos"))]
    let builder = builder.decorations(titlebar::decorated(handle)).initialization_script(titlebar::script(handle));
    let builder = builder.on_page_load(|window, payload| {
        ui_scale::apply(window.as_ref());
        if matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) {
            traffic_lights::place(&window.as_ref().window());
            page_loaded(window.app_handle());
        }
    });
    match builder.build() {
        Ok(window) => {
            reveal::conceal(&window);
            traffic_lights::place(&window.as_ref().window());
            window_state::restore(&window, &place);
            true
        }
        Err(_) => false,
    }
}

fn engine_exit_code(handle: &tauri::AppHandle) -> Option<i32> {
    let state = handle.state::<Backend>();
    let mut waited = Duration::ZERO;
    while waited < engine_start::EXIT_WAIT {
        if let Ok(mut slot) = state.0.lock() {
            let seen = slot.as_mut().map(|child| child.try_wait());
            match seen {
                Some(Ok(Some(status))) => return status.code(),
                Some(Ok(None)) => {}
                _ => return None,
            };
        }
        std::thread::sleep(engine_start::EXIT_STEP);
        waited += engine_start::EXIT_STEP;
    }
    None
}

fn engine_failed(handle: &tauri::AppHandle, failure: engine_start::Failure, tail: &engine_start::Tail) {
    let failure = match failure {
        engine_start::Failure::Stopped(None) => engine_start::Failure::Stopped(engine_exit_code(handle)),
        other => other,
    };
    let text = engine_start::message(&failure, &tail.lines(), engine_start::engine_log().as_deref());
    let _ = handle
        .dialog()
        .message(text)
        .title(engine_start::APP)
        .kind(tauri_plugin_dialog::MessageDialogKind::Error)
        .blocking_show();
    close_splash(handle);
    kill_backend(handle);
    handle.exit(1);
}

fn single_instance() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri_plugin_single_instance::Builder::<tauri::Wry>::new()
        .callback(|app, args, cwd| {
            open_launch(app, launch_from_args(&args, Some(&cwd)));
            show_main_window(app);
        })
        .build()
}

fn main() {
    #[cfg(target_os = "linux")]
    system_wayland::use_system_wayland();
    reveal::mark_launch();
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder.on_web_content_process_terminate(window_state::on_renderer_stopped);
    let app = builder
        .plugin(single_instance())
        .manage(OpenQueue(Mutex::new(Opens::default())))
        .manage(window_state::Memory::default())
        .manage(Backend(Mutex::new(None)))
        .manage(desk::Desk::default());
    #[cfg(target_os = "linux")]
    let app = app.manage(desktop_entry::DesktopEntry::default());
    let app = app
        .on_window_event(|window, event| {
            window_state::track(window, event);
            if window.label() == "main"
                && matches!(
                    event,
                    WindowEvent::Resized(_) | WindowEvent::Focused(_) | WindowEvent::ThemeChanged(_) | WindowEvent::ScaleFactorChanged { .. }
                )
            {
                traffic_lights::place(window);
            }
        })
        .invoke_handler(tauri::generate_handler![
            reveal::app_ready,
            text_edit::text_edit,
            files::pick_folder,
            files::pick_files,
            files::reveal_in_folder,
            files::open_with_default,
            desk::desk_capabilities,
            desk::desk_start,
            desk::desk_close,
            desk::desk_ocr,
            desk::desk_awake_get,
            desk::desk_awake_set,
            desk::desk_topmost_toggle,
            desk::desk_shortcuts_set,
            osint::osint_menu_status,
            osint::osint_menu_install,
            osint::osint_menu_remove,
            desktop_entry_status,
            desktop_entry_set,
            ui_scale::ui_scale_get,
            ui_scale::ui_scale_set,
            titlebar::titlebar_get,
            titlebar::titlebar_set,
            window_store::window_store_set
        ])
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();
            reveal::round_splash(&handle);
            #[cfg(target_os = "linux")]
            desktop_entry::sync(&handle, &DESKTOP);
            let launch_args: Vec<String> = std::env::args().collect();
            open_launch(&handle, launch_from_args(&launch_args, None));

            if let Some(url) = dev_engine_url() {
                tauri::async_runtime::spawn(async move {
                    if !open_main(&handle, &url, None) {
                        engine_failed(&handle, engine_start::Failure::Window, &engine_start::Tail::default());
                    }
                });
                return Ok(());
            }

            let spawned = match packaged::engine_program(&handle) {
                Some(program) => start_engine(&program).map_err(|err| engine_start::Failure::NotStarted(err.to_string())),
                None => Err(engine_start::Failure::Missing),
            };
            tauri::async_runtime::spawn(async move {
                let mut tail = engine_start::Tail::default();
                let found = match spawned {
                    Ok((child, rx)) => {
                        if let Ok(mut slot) = handle.state::<Backend>().0.lock() {
                            *slot = Some(child);
                        }
                        read_port(rx, &mut tail).await
                    }
                    Err(failure) => Err(failure),
                };
                let failure = match found {
                    Ok((port, key)) if open_main(&handle, &format!("http://127.0.0.1:{port}"), key.as_deref()) => return,
                    Ok(_) => engine_start::Failure::Window,
                    Err(failure) => failure,
                };
                engine_failed(&handle, failure, &tail);
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building the formtools app");

    app.run(|handle, event| match event {
        RunEvent::Exit => {
            window_state::flush(handle);
            desk::shutdown(handle);
            kill_backend(handle);
        }
        #[cfg(target_os = "macos")]
        RunEvent::Opened { urls } => {
            let paths = urls
                .iter()
                .filter_map(|url| url.to_file_path().ok())
                .map(|path| path.to_string_lossy().into_owned())
                .collect();
            open_launch(handle, Launch { tool: None, paths });
            show_main_window(handle);
        }
        _ => {}
    });
}
