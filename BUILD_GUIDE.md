# 📦 Guia de Compilação — R6 Tube Player

Este guia explica como compilar o app para **Android (APK)** e **Desktop (Windows/Mac/Linux)** com **atualizações automáticas**.

> ✅ **Como funciona o auto-update:** Tanto o APK quanto o app desktop carregam o conteúdo de `https://r6-xplayer.r6conect.com.br` (Hostinger). Toda vez que a branch publicada (`migracao-local`) receber um push, a Hostinger publica de novo e os apps já instalados pelos usuários mostram a versão nova automaticamente — sem precisar recompilar nem reinstalar nada.
>
> ⚠️ **Mudança de endereço (dez/2026):** os apps compilados antes desta data abrem `https://r6tubeplayer.lovable.app`. Para passarem a abrir o site novo, é preciso **gerar e distribuir novos instaladores** uma única vez.

---

## 🚀 Passo 0 — Preparar o projeto (uma única vez)

1. No seu computador, clone o repositório:
   ```bash
   git clone <seu-repo>
   cd <seu-repo>
   npm install
   ```

Sempre que houver mudança na configuração nativa, faça:
```bash
git pull
npm install
```

---

## 🤖 ANDROID — Compilar APK pelo Android Studio

### Pré-requisitos
- [Android Studio](https://developer.android.com/studio) instalado
- Java JDK 17+

### Passos

1. **Adicionar a plataforma Android (só na primeira vez):**
   ```bash
   npx cap add android
   ```

2. **Sincronizar a configuração:**
   ```bash
   npm run build
   npx cap sync android
   ```

3. **Abrir no Android Studio:**
   ```bash
   npx cap open android
   ```

4. No Android Studio:
   - Aguarde o Gradle terminar de sincronizar.
   - Menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
   - O APK fica em: `android/app/build/outputs/apk/debug/app-debug.apk`.

5. **Para gerar APK assinado (release / Play Store):**
   - Menu **Build → Generate Signed Bundle / APK** → siga o assistente para criar uma keystore.

### ✅ Auto-update do Android
O `capacitor.config.ts` está configurado com `server.url` apontando para o site publicado, **sem cache** (headers `no-cache` no `index.html` + user-agent customizado). Isso faz o APK carregar a versão mais recente do site toda vez que abre.

### ⚠️ IMPORTANTE — Por que meu APK antigo não atualiza?

Se você instalou o APK ANTES desta correção de cache, o WebView do Android guardou a versão antiga em cache e **não vai atualizar sozinho**. Você precisa fazer UMA das opções abaixo (só uma vez):

**Opção A (rápida) — Limpar dados do app no celular:**
1. Configurações do Android → Apps → R6Tube Player
2. Armazenamento → **Limpar cache** E **Limpar dados**
3. Abra o app de novo — vai carregar a versão mais nova

**Opção B (definitiva) — Recompilar o APK com a nova config:**
1. `git pull` no seu repositório
2. `npm install && npm run build && npx cap sync android`
3. Abra no Android Studio e gere um novo APK
4. Reinstale nos dispositivos

Depois disso, **todas as próximas publicações do site aparecem automaticamente** sem precisar mexer em nada.

> ⚠️ Quem instalar o APK precisa estar online. Se quiser modo offline, remova o bloco `server` do `capacitor.config.ts` e rode `npx cap sync` novamente.

---

## 🖥️ DESKTOP — Compilar para Windows / Mac / Linux (Tauri)

### Pré-requisitos
- [Rust](https://www.rust-lang.org/tools/install) instalado
- **Windows:** Microsoft C++ Build Tools
- **Mac:** Xcode Command Line Tools (`xcode-select --install`)
- **Linux:** `sudo apt install libwebkit2gtk-4.0-dev build-essential libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev`

### Passos

1. **Instalar a CLI do Tauri (uma única vez):**
   ```bash
   npm install --save-dev @tauri-apps/cli
   ```

2. **Compilar o instalador:**
   ```bash
   npx tauri build
   ```

3. Os instaladores ficam em:
   - **Windows:** `src-tauri/target/release/bundle/msi/*.msi` (ou `nsis/*.exe`)
   - **Mac:** `src-tauri/target/release/bundle/dmg/*.dmg`
   - **Linux:** `src-tauri/target/release/bundle/appimage/*.AppImage` (ou `.deb`)

### ✅ Auto-update do Desktop
O `src-tauri/tauri.conf.json` está configurado com:
```json
"url": "https://r6-xplayer.r6conect.com.br"
```
A janela do Tauri abre direto o site publicado. Toda nova publicação do site aparece imediatamente para todos os usuários do desktop. **Sem recompilar nada.**

---

## 🔁 Fluxo de trabalho diário

1. Você edita o código localmente (com o Claude Code) na branch `migracao-local`.
2. Faz push para o GitHub — a Hostinger compila e publica sozinha.
3. ✅ Pronto — todos os APKs Android e apps desktop instalados pelos usuários carregam a nova versão na próxima abertura.

## 🛡️ Por que um não atrapalha o outro?

- **Android (Capacitor):** usa as pastas `/android` e `capacitor.config.ts`.
- **Desktop (Tauri):** usa a pasta `/src-tauri` e `tauri.conf.json`.
- Eles são **totalmente independentes** — pastas, configs e ferramentas separadas. Compilar um não afeta o outro.

---

## ❓ Quando eu PRECISO recompilar?

Você só precisa recompilar e redistribuir o APK/instalador desktop quando:
- Mudar o ícone do app
- Mudar o nome do app
- Mudar a tela de splash
- Mudar permissões nativas (câmera, notificações, etc.)
- Atualizar o Capacitor ou Tauri para uma nova versão
- Mudar o endereço do site (`server.url` no Capacitor / `url` no Tauri)

**Mudanças de UI, telas, lógica, banco, etc. → Apenas push na branch publicada. Pronto.** 🎉
