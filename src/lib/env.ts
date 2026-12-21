import Constants from 'expo-constants';

interface Extra {
  apiUrl?: string;
  sentryDsn?: string;
  googleSignInClientId?: string;
  barangayHotline?: string;
  routingUrl?: string;
  mapsEnabled?: boolean;
  eas?: { projectId?: string };
}

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

const apiUrl = (extra.apiUrl ?? '').trim().replace(/\/+$/, '');
const routingUrl = (extra.routingUrl ?? '').trim().replace(/\/+$/, '');

/** Expo Go ships its own Google Maps key, so the map renders there without ours. */
const inExpoGo = Constants.executionEnvironment === 'storeClient';

/** Public OSRM demo: fine for development, no SLA. Override with ROUTING_URL. */
export const DEFAULT_ROUTING_URL = 'https://router.project-osrm.org';

export const env = {
  /** RELIEFNET Laravel backend origin, without a trailing slash and without /api. */
  apiUrl,
  sentryDsn: extra.sentryDsn ?? '',
  googleClientId: extra.googleSignInClientId ?? '',
  barangayHotline: extra.barangayHotline ?? '+639171234567',
  /** OSRM-compatible origin for road routes on the evacuation map. */
  routingUrl: routingUrl || DEFAULT_ROUTING_URL,
  mapsEnabled: process.env.EXPO_OS === 'ios' || inExpoGo || Boolean(extra.mapsEnabled),
  easProjectId: extra.eas?.projectId ?? '',
  appVersion: Constants.expoConfig?.version ?? '0.0.0',
  /** Keep sessions, drafts and caches separate for each backend environment. */
  backendStorageId: `reliefnet-v2-${encodeURIComponent(apiUrl || 'unconfigured')}`,
};
