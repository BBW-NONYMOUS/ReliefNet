import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import type { StateStorage } from 'zustand/middleware';

import { env } from '@/lib/env';

/** The slice of the MMKV API this app uses; the Expo Go fallback implements the same shape. */
interface KeyValueStore {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): boolean | void;
}

/**
 * Expo Go has no MMKV (it needs a development build), so there the same data is kept
 * in memory and mirrored to one JSON file. Slower than MMKV, but it lets the app run in
 * Expo Go for testing and still survive a reload.
 */
function createFileStore(id: string): KeyValueStore {
  const data = new Map<string, string>();
  let file: File | null = null;
  let writing: ReturnType<typeof setTimeout> | null = null;

  try {
    file = new File(Paths.document, `${id.replace(/[^a-z0-9-]/gi, '_')}.json`);
    if (file.exists) {
      for (const [key, value] of Object.entries(JSON.parse(file.textSync()) as Record<string, string>)) {
        data.set(key, value);
      }
    }
  } catch {
    // Unreadable or missing file: start empty and keep working in memory.
  }

  const persist = () => {
    if (!file || writing) return;
    writing = setTimeout(() => {
      writing = null;
      try {
        if (!file!.exists) file!.create({ intermediates: true });
        file!.write(JSON.stringify(Object.fromEntries(data)));
      } catch {
        // Storage is best-effort here; the in-memory copy still serves this session.
      }
    }, 200);
  };

  return {
    getString: (key) => data.get(key),
    set: (key, value) => {
      data.set(key, value);
      persist();
    },
    remove: (key) => {
      const removed = data.delete(key);
      persist();
      return removed;
    },
  };
}

function createStore(): KeyValueStore {
  if (Constants.executionEnvironment === 'storeClient') {
    return createFileStore(env.backendStorageId);
  }
  // Loaded lazily: importing MMKV in Expo Go throws because its native module is missing.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
  return createMMKV({ id: env.backendStorageId });
}

/**
 * Fast synchronous key-value storage (MMKV). Holds non-secret state only:
 * the cached user profile, drafts, the offline outbox and the query cache.
 * The auth token never goes here — see src/services/secureToken.ts.
 */
export const mmkv = createStore();

export const storage = {
  getJSON<T>(key: string): T | null {
    const raw = mmkv.getString(key);
    if (raw == null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setJSON(key: string, value: unknown): void {
    mmkv.set(key, JSON.stringify(value));
  },
  getString(key: string): string | null {
    return mmkv.getString(key) ?? null;
  },
  setString(key: string, value: string): void {
    mmkv.set(key, value);
  },
  remove(key: string): void {
    mmkv.remove(key);
  },
};

/** Adapter for zustand's `persist` middleware. */
export const zustandStorage: StateStorage = {
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => mmkv.set(name, value),
  removeItem: (name) => {
    mmkv.remove(name);
  },
};

/** Async-shaped adapter for the TanStack Query persister. */
export const queryCacheStorage = {
  getItem: async (key: string) => mmkv.getString(key) ?? null,
  setItem: async (key: string, value: string) => mmkv.set(key, value),
  removeItem: async (key: string) => {
    mmkv.remove(key);
  },
};
