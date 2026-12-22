import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Runtime configuration. Static config lives in app.json; this file layers on
 * values that come from the environment (.env, EAS secrets) and exposes them to
 * the app through `Constants.expoConfig.extra` (read in src/lib/env.ts).
 *
 * Never put provider secrets here: everything in `extra` ships inside the app.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  // Maps: MapLibre with OpenFreeMap tiles (no API key needed).
  const plugins = [...(config.plugins ?? []), '@maplibre/maplibre-react-native'];

  // CI sets this to the run number so every APK installs over the previous one.
  const versionCode = Number(process.env.ANDROID_VERSION_CODE) || config.android?.versionCode;

  return {
    ...(config as ExpoConfig),
    android: { ...config.android, ...(versionCode ? { versionCode } : {}) },
    plugins,
    extra: {
      ...config.extra,
      apiUrl: process.env.API_URL ?? '',
      sentryDsn: process.env.SENTRY_DSN ?? '',
      googleSignInClientId: process.env.GOOGLE_CLIENT_ID ?? '',
      barangayHotline: process.env.BARANGAY_HOTLINE ?? '+639171234567',
      // OSRM-compatible routing server for in-app evacuation routes. Empty →
      // the public OSRM demo (development only); self-host for production.
      routingUrl: process.env.ROUTING_URL ?? '',
      eas: { projectId: process.env.EAS_PROJECT_ID ?? config.extra?.eas?.projectId },
    },
  };
};
