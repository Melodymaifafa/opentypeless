use crate::pipeline;
use crate::storage;
use crate::tray;
use crate::HotkeyIntentCache;
use tauri_plugin_global_shortcut::GlobalShortcutExt;

#[tauri::command]
pub fn refresh_tray_labels(app: tauri::AppHandle) -> Result<(), String> {
    tray::refresh_tray(&app);
    Ok(())
}

#[tauri::command]
pub fn check_accessibility_permission() -> bool {
    pipeline::is_accessibility_trusted()
}

#[tauri::command]
pub fn request_accessibility_permission() -> bool {
    pipeline::request_accessibility_permission()
}

/// Update the primary hotkey (translate intent unchanged). Kept for the
/// existing single-key recorder UI which only sends `hotkey`.
#[tauri::command]
pub async fn update_hotkey(
    app: tauri::AppHandle,
    config_state: tauri::State<'_, storage::ConfigManager>,
    intent_cache: tauri::State<'_, HotkeyIntentCache>,
    hotkey: String,
) -> Result<(), String> {
    // Validate before persisting so a bad combo can't lock out the user.
    crate::parse_hotkey(&hotkey).ok_or_else(|| format!("Invalid hotkey: {}", hotkey))?;

    let mut config = config_state.load().await.map_err(|e| e.to_string())?;
    config.hotkey = hotkey;
    apply_hotkeys(&app, &config_state, &intent_cache, config).await
}

/// Update the second (translate-mode) hotkey and the primary key's translate
/// intent in one call. An empty `hotkey_secondary` disables the second key.
#[tauri::command]
pub async fn update_translate_hotkey(
    app: tauri::AppHandle,
    config_state: tauri::State<'_, storage::ConfigManager>,
    intent_cache: tauri::State<'_, HotkeyIntentCache>,
    hotkey_secondary: String,
    hotkey_translate_intent: String,
) -> Result<(), String> {
    // Validate the secondary combo only when one is provided.
    if !hotkey_secondary.trim().is_empty() {
        crate::parse_hotkey(&hotkey_secondary)
            .ok_or_else(|| format!("Invalid hotkey: {}", hotkey_secondary))?;
    }

    let mut config = config_state.load().await.map_err(|e| e.to_string())?;
    config.hotkey_secondary = hotkey_secondary;
    config.hotkey_translate_intent = hotkey_translate_intent;
    apply_hotkeys(&app, &config_state, &intent_cache, config).await
}

/// Persist the config, re-register both shortcuts, and refresh the intent cache.
async fn apply_hotkeys(
    app: &tauri::AppHandle,
    config_state: &storage::ConfigManager,
    intent_cache: &HotkeyIntentCache,
    config: storage::AppConfig,
) -> Result<(), String> {
    config_state.save(&config).await.map_err(|e| e.to_string())?;
    let intents = crate::register_hotkeys_from_config(app, &config);
    *intent_cache.0.lock().unwrap_or_else(|e| e.into_inner()) = intents;
    Ok(())
}

/// Temporarily unregister all global shortcuts so the webview can capture key events.
#[tauri::command]
pub fn pause_hotkey(app: tauri::AppHandle) -> Result<(), String> {
    app.global_shortcut()
        .unregister_all()
        .map_err(|e| e.to_string())
}

/// Re-register the current hotkey(s) from config after the recorder UI is done
/// capturing keys. Re-registers both shortcuts and refreshes the intent cache.
#[tauri::command]
pub async fn resume_hotkey(
    app: tauri::AppHandle,
    config_state: tauri::State<'_, storage::ConfigManager>,
    intent_cache: tauri::State<'_, HotkeyIntentCache>,
) -> Result<(), String> {
    let config = config_state.load().await.map_err(|e| e.to_string())?;
    let intents = crate::register_hotkeys_from_config(&app, &config);
    *intent_cache.0.lock().unwrap_or_else(|e| e.into_inner()) = intents;
    Ok(())
}
