import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: "app.thor.assistant",
  appName: "Thor",
  webDir: "native/www",
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: serverUrl.startsWith("http://"),
        },
      }
    : {}),
  android: {
    allowMixedContent: false,
    backgroundColor: "#0a0a0a",
  },
  plugins: {
    SplashScreen: {
      backgroundColor: "#0a0a0a",
      showSpinner: false,
    },
  },
};

export default config;
