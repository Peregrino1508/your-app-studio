#![cfg_attr(
  all(not(debug_assertions), target_os = "windows"),
  windows_subsystem = "windows"
)]

use tauri::Manager;

fn main() {
  tauri::Builder::default()
    .setup(|app| {
      #[cfg(windows)]
      if let Some(window) = app.get_window("main") {
        iframe_fix::apply(&window);
      }
      #[cfg(not(windows))]
      let _ = app;
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

/// Correção do vídeo preto do Google Drive no app de Windows.
///
/// O Tauri 1 (biblioteca wry 0.24) injeta em TODAS as páginas, inclusive nos iframes, um script que
/// cria `window.ipc` travado (não pode ser trocado). O player do Google Drive tem uma variável global
/// chamada `ipc` no próprio código; como ela não pode ser criada, o player quebra e fica preto.
///
/// Aqui removemos esse script e o colocamos de volta só para a página principal do app
/// (`window === window.top`), deixando os iframes (Drive, YouTube, MEGA...) limpos.
///
/// O WebView2 numera os scripts na ordem em que entram. Com tauri 1.8.3 / wry 0.24.12 (Cargo.lock)
/// há 5 scripts e o do `ipc` é o número "2" (verificado em 2026-12-10). Para não remover o script
/// errado se o Tauri for atualizado, a correção só age quando a contagem bate (próximo número = "6").
#[cfg(windows)]
mod iframe_fix {
  use std::sync::mpsc;
  use webview2_com::{
    AddScriptToExecuteOnDocumentCreatedCompletedHandler,
    Microsoft::Web::WebView2::Win32::ICoreWebView2,
  };
  use windows::core::PCWSTR;

  const IPC_SCRIPT_ID: &str = "2";
  const EXPECTED_NEXT_ID: &str = "6";

  /// Mesmo script da wry 0.24 (webview2/mod.rs), agora só na página principal.
  const MAIN_FRAME_IPC: &str = r#"if (window === window.top) {
Object.defineProperty(window, 'ipc', {
  value: Object.freeze({postMessage:s=>window.chrome.webview.postMessage(s)})
});
window.addEventListener('mousedown', (e) => {
  if (e.buttons === 1) window.chrome.webview.postMessage('__WEBVIEW_LEFT_MOUSE_DOWN__')
});
window.addEventListener('mousemove', (e) => window.chrome.webview.postMessage('__WEBVIEW_MOUSE_MOVE__'));
}"#;

  fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
  }

  /// Adiciona um script e devolve o número que o WebView2 deu a ele.
  fn add_script(core: &ICoreWebView2, js: &str) -> Option<String> {
    let core = core.clone();
    let js = wide(js);
    let (tx, rx) = mpsc::channel();
    let ok = AddScriptToExecuteOnDocumentCreatedCompletedHandler::wait_for_async_operation(
      Box::new(move |handler| unsafe {
        core
          .AddScriptToExecuteOnDocumentCreated(PCWSTR::from_raw(js.as_ptr()), &handler)
          .map_err(webview2_com::Error::WindowsError)
      }),
      Box::new(move |result, id| {
        let _ = tx.send(id);
        result
      }),
    );
    ok.ok().and_then(|_| rx.try_recv().ok())
  }

  fn remove_script(core: &ICoreWebView2, id: &str) {
    let id = wide(id);
    unsafe {
      let _ = core.RemoveScriptToExecuteOnDocumentCreated(PCWSTR::from_raw(id.as_ptr()));
    }
  }

  pub fn apply(window: &tauri::Window) {
    let _ = window.with_webview(|webview| unsafe {
      let Ok(core) = webview.controller().CoreWebView2() else {
        return;
      };
      // Script vazio só para descobrir quantos scripts já existem.
      let Some(probe) = add_script(&core, "/* r6 probe */") else {
        return;
      };
      remove_script(&core, &probe);
      if probe != EXPECTED_NEXT_ID {
        return; // versão do Tauri diferente da verificada: não mexe em nada
      }
      remove_script(&core, IPC_SCRIPT_ID);
      add_script(&core, MAIN_FRAME_IPC);
    });
  }
}
