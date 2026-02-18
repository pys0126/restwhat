// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

// 显示提醒通知
#[tauri::command]
async fn show_reminder_notification(
    app: tauri::AppHandle,
    interval_minutes: u64,
) -> Result<(), String> {
    use tauri_plugin_notification::NotificationExt;

    let notification = app
        .notification()
        .builder()
        .title("休了么 - 休息提醒")
        .body(format!(
            "工作{}分钟了，休息一下吧！",
            interval_minutes
        ))
        .icon("icons/icon.png");

    notification
        .show()
        .map_err(|e| format!("显示通知失败: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            show_reminder_notification
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
