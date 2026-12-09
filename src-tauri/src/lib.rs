#[cfg(desktop)]
use tauri::Manager;

#[cfg(desktop)]
fn fit_window_to_monitor(app: &tauri::App) {
    // Fit the initial window to the current monitor. This keeps the app usable
    // on 1366×768 laptops and on displays with 125%/150% scaling.
    if let Some(window) = app.get_webview_window("main") {
        if let Ok(Some(monitor)) = window.current_monitor() {
            let scale = monitor.scale_factor();
            let logical_width = monitor.size().width as f64 / scale;
            let logical_height = monitor.size().height as f64 / scale;
            let width = (logical_width - 96.0).clamp(960.0, 1360.0);
            let height = (logical_height - 112.0).clamp(600.0, 940.0);
            let _ = window.set_size(tauri::LogicalSize::new(width, height));
            let _ = window.center();
        }
    }
}

#[cfg(mobile)]
fn fit_window_to_monitor(_app: &tauri::App) {}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            fit_window_to_monitor(app);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running GlyphTrace");
}
