import { getLocales } from 'expo-localization';
import { I18n, type TranslateOptions } from 'i18n-js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/services/storage';

import en from './en';
import fil from './fil';

export type Language = 'en' | 'fil';
export type LanguagePref = Language | 'system';

const i18n = new I18n({ en, fil });
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

/** Device language → supported language. Tagalog/Filipino devices get `fil`. */
export function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode ?? 'en';
  return code === 'fil' || code === 'tl' ? 'fil' : 'en';
}

interface LanguageState {
  pref: LanguagePref;
  setPref: (pref: LanguagePref) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      pref: 'system',
      setPref: (pref) => set({ pref }),
    }),
    { name: 'language', storage: createJSONStorage(() => zustandStorage) },
  ),
);

function resolve(pref: LanguagePref): Language {
  return pref === 'system' ? deviceLanguage() : pref;
}

i18n.locale = resolve(useLanguageStore.getState().pref);
useLanguageStore.subscribe((s) => {
  i18n.locale = resolve(s.pref);
});

// ---- typed keys: 'auth.logIn' | 'resident.reportTitle' | ...
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type TKey = Leaves<typeof en>;
export type TParams = Record<string, string | number | null | undefined>;

/** Translate outside React (services, notifications). */
export function t(key: TKey, params?: TParams): string {
  return i18n.t(key, params as TranslateOptions);
}

/** Translate a key built at runtime (e.g. `status.${status}`), falling back to the raw value. */
export function tDynamic(key: string, fallback: string, params?: TParams): string {
  const out = i18n.t(key, { defaultValue: fallback, ...(params as TranslateOptions) });
  return out.startsWith('[missing') ? fallback : out;
}

/** Hook that re-renders the component when the language changes. */
export function useT() {
  const pref = useLanguageStore((s) => s.pref);
  return { t, tDynamic, language: resolve(pref), pref };
}

export function currentLanguage(): Language {
  return resolve(useLanguageStore.getState().pref);
}
