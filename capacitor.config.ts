import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.d0296a47fedc44a7aa9ffb95786f5a90',
  appName: 'R6Tube Player',
  webDir: 'dist',
  // ============================================================
  // AUTO-UPDATE STRATEGY (Android)
  // ------------------------------------------------------------
  // O app carrega o site publicado diretamente. Toda vez que você
  // clicar em "Publish" no Lovable, o APK instalado vai mostrar
  // a versão nova automaticamente (sem recompilar / reinstalar).
  //
  // Se quiser empacotar o conteúdo dentro do APK (modo offline),
  // basta REMOVER o bloco "server" abaixo e rodar `npx cap sync`.
  // ============================================================
  server: {
    url: 'https://r6tubeplayer.lovable.app',
    cleartext: false,
    androidScheme: 'https',
  },
  // Versioning - increment these before each release
  // versionCode: always increment (1, 2, 3...)
  // versionName: semantic versioning (MAJOR.MINOR.PATCH)
  android: {
    buildOptions: {
      releaseType: 'APK',
    }
  },
  ios: {
    scheme: 'R6Tube Player',
  },
  plugins: {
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
