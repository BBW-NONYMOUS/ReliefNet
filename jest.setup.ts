/* eslint-disable @typescript-eslint/no-require-imports */
// Native modules that have no JS fallback under Jest.

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

// MMKV's Nitro module can't load under Jest; an in-memory map behaves the same.
jest.mock('react-native-mmkv', () => {
  const createMMKV = () => {
    const map = new Map<string, string | number | boolean>();
    return {
      set: (k: string, v: string | number | boolean) => void map.set(k, v),
      getString: (k: string) => {
        const v = map.get(k);
        return typeof v === 'string' ? v : undefined;
      },
      getNumber: (k: string) => map.get(k) as number | undefined,
      getBoolean: (k: string) => map.get(k) as boolean | undefined,
      contains: (k: string) => map.has(k),
      remove: (k: string) => map.delete(k),
      getAllKeys: () => [...map.keys()],
      clearAll: () => map.clear(),
    };
  };
  return { createMMKV };
});

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => void store.set(k, v)),
    deleteItemAsync: jest.fn(async (k: string) => void store.delete(k)),
  };
});

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(async () => undefined),
  selectionAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[test]' })),
  setBadgeCountAsync: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
}));

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  useReducedMotion: () => false,
}));

// react-aria (pulled in by gluestack-ui) probes `window.screen` at import time
// when NODE_ENV=test; the React Native Jest environment has a `window` without it.
const g = globalThis as { window?: { screen?: unknown } };
if (g.window && !g.window.screen) {
  Object.defineProperty(g.window, 'screen', { value: {}, configurable: true, writable: true });
}
