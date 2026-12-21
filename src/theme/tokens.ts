/**
 * RELIEFNET design tokens — the single source of truth for every visual value.
 *
 * tailwind.config.js mirrors these values so NativeWind classes (`bg-primary`,
 * `text-text-secondary`, `rounded-card`) resolve to the same numbers. The test in
 * src/theme/__tests__/tokens.test.ts fails if the two ever drift.
 */

export const colors = {
  /** Brand blue. White text on it is 5.8:1. */
  primary: '#1565C0',
  'primary-dark': '#0D47A1',
  'primary-light': '#E3F0FC',
  danger: '#C62828',
  'danger-light': '#FFEBEE',
  warning: '#FF8F00',
  'warning-light': '#FFF3E0',
  success: '#2E7D32',
  'success-light': '#E8F5E9',
  info: '#1E88E5',
  /** Amber call-to-action fill. Always paired with `cta-ink` text, never white. */
  cta: '#FF8F00',
  'cta-ink': '#1F1300',
  'cta-pressed': '#FFB74D',
  /** "Priority" status family (orange, distinct from the amber "in progress"). */
  'priority-light': '#FFEDD5',
  'priority-ink': '#9A3412',
  /** Neutral "reported / pending" status family. */
  'neutral-light': '#F1F3F5',
  'neutral-ink': '#374151',
  bg: '#F4F7FB',
  card: '#FFFFFF',
  muted: '#EEF2F6',
  text: '#0F172A',
  'text-secondary': '#475569',
  /** Flat card and divider hairline. */
  border: '#D5DCE5',
  /** Input / outline-button border: 3:1 against white (WCAG non-text contrast). */
  'border-strong': '#848FA0',
  inverse: '#FFFFFF',
  /** Muted text on the primary-blue header band. */
  'inverse-secondary': '#DCE8F5',
  /*
   * "Ink" colours: darker text tones for text sitting on a *-light tint. The bright
   * hue is kept for fills, dots and icons only; text on a tint always uses the ink.
   */
  'danger-ink': '#B71C1C',
  'warning-ink': '#8A4B00',
  'success-ink': '#1B5E20',
  'info-ink': '#0D47A1',
  /** Secondary accent: progress and completed steps. Icons/fills, or text on white. */
  teal: '#0B7A76',
  'teal-light': '#E0F2F1',
} as const;

export type ColorToken = keyof typeof colors;

/** 4px base unit. Keys match Tailwind spacing keys (p-4 = 16px). */
export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
} as const;

/** Inputs and buttons 8, cards 12. */
export const radii = {
  input: 8,
  field: 8,
  card: 12,
  sheet: 20,
  pill: 999,
} as const;

/**
 * Type scale in px. Names are the Tailwind `text-*` keys. Body text is 16 and
 * nothing a person must read is below 12; badges and captions use 13.
 */
export const fontSize = {
  caption: 12,
  label: 13,
  footnote: 14,
  body: 16,
  callout: 16,
  subhead: 17,
  headline: 18,
  title3: 20,
  title2: 24,
  title1: 28,
  display: 36,
} as const;

export type FontSizeToken = keyof typeof fontSize;

/** Line heights paired with each size (≈1.35×, rounded to whole px). */
export const lineHeight: Record<FontSizeToken, number> = {
  caption: 16,
  label: 18,
  footnote: 20,
  body: 22,
  callout: 22,
  subhead: 24,
  headline: 24,
  title3: 26,
  title2: 30,
  title1: 34,
  display: 42,
};

/**
 * Inter is loaded as four static files, so weight is chosen by family name.
 * Setting `fontWeight` on top would make Android fall back to the system font.
 */
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type FontWeightToken = keyof typeof fontFamily;

/**
 * Display face for titles and headings (Plus Jakarta Sans). Body copy stays Inter.
 * Tailwind: `font-display` (800) and `font-display-bold` (700).
 */
export const displayFamily = {
  display: 'PlusJakartaSans_800ExtraBold',
  'display-bold': 'PlusJakartaSans_700Bold',
} as const;

/**
 * CSS box-shadow strings (RN 0.76+ `boxShadow` style). Cards are flat (1px
 * border, no shadow); shadows are only for things that float: map controls,
 * sheets, toasts and the tab-bar action.
 */
export const shadows = {
  card: '0 1px 2px rgba(15, 23, 42, 0.04)',
  raised: '0 4px 12px rgba(15, 23, 42, 0.08)',
  fab: '0 6px 16px rgba(255, 143, 0, 0.35)',
} as const;

/** 200 ms ease-out is the default transition; press = scale 0.97. */
export const motion = {
  fast: 150,
  base: 200,
  slow: 400,
  pressScale: 0.97,
} as const;

/** Minimum touch target (WCAG 2.5.8 / platform HIG). */
export const touchTarget = 48;

export const tokens = {
  colors,
  spacing,
  radii,
  fontSize,
  lineHeight,
  fontFamily,
  displayFamily,
  shadows,
  motion,
};
