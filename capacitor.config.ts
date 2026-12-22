import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.d0296a47fedc44a7aa9ffb95786f5a90',
  appName: 'r6-xplayer',
  webDir: 'dist',
  // ============================================================
  // AUTO-UPDATE STRATEGY (Android)
  // ------------------------------------------------------------
  // O app carrega o site publicado diretamente (Hostinger). Toda vez
  // que a branch publicada receber um push, a Hostinger publica de
  // novo e o APK instalado mostra a versão nova automaticamente.
  //
  // IMPORTANTE: o WebView do Android faz cache agressivo. As
  // opções abaixo (allowMixedContent + overrideUserAgent +
  // limpar cache na inicialização via webContentsDebuggingEnabled
  // e o meta no index.html) garantem que o conteúdo seja sempre
  // recarregado da rede.
  // ============================================================
  server: {
    url: 'https://r6-xplayer.r6conect.com.br',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    buildOptions: {
      releaseType: 'APK',
    },
    // Permite debugging e desativa caches agressivos do WebView
    webContentsDebuggingEnabled: true,
    allowMixedContent: false,
    // User-agent customizado força o WebView a se identificar como
    // um navegador "novo" e evita reuso de cache antigo entre versões
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 R6TubeApp',
  },
  ios: {
    scheme: 'R6Tube Player',
  },
  plugins: {
    // O espaço da barra da hora e dos botões é reservado no MainActivity.java.
    // DARK = hora e ícones brancos, porque o fundo da barra é escuro.
    SystemBars: {
      insetsHandling: 'disable',
      style: 'DARK',
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#000000",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    }
  }
};

export default config;
