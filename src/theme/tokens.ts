/**
 * RELIEFNET design tokens — the single source of truth for every visual value.
 *
 * tailwind.config.js mirrors these values so NativeWind classes (`bg-primary`,
 * `text-text-secondary`, `rounded-card`) resolve to the same numbers. The test in
 * src/theme/__tests__/tokens.test.ts fails if the two ever drift.
 */

export const colors = {
  primary: '#1D5FA6',
  'primary-dark': '#154A82',
  'primary-light': '#E4EDF9',
  danger: '#D1434C',
  'danger-light': '#FCE9EA',
  warning: '#D98A0B',
  'warning-light': '#FDF1DB',
  success: '#2B9A61',
  'success-light': '#E1F4E9',
  info: '#2D7FD3',
  bg: '#F3F5F9',
  card: '#FFFFFF',
  muted: '#EAEEF4',
  text: '#121826',
  'text-secondary': '#5F687A',
  border: '#E1E5EC',
  inverse: '#FFFFFF',
  /*
   * "Ink" colours: darker text tones for text sitting on a *-light tint. The Figma
   * hue on its own tint fails WCAG AA (e.g. warning on warning-light is 2.5:1), so
   * badges and tinted labels use these; fills and icons keep the Figma hue.
   */
  'danger-ink': '#B32F38',
  'warning-ink': '#8A5600',
  'success-ink': '#1E7347',
  'info-ink': '#1A68B8',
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

export const radii = {
  input: 12,
  field: 16,
  card: 22,
  pill: 999,
} as const;

/** Type scale in px. Names are the Tailwind `text-*` keys. */
export const fontSize = {
  caption: 11,
  label: 12,
  footnote: 13,
  body: 14,
  callout: 15,
  subhead: 16,
  headline: 18,
  title3: 20,
  title2: 24,
  title1: 26,
  display: 32,
} as const;

export type FontSizeToken = keyof typeof fontSize;

/** Line heights paired with each size (≈1.35×, rounded to whole px). */
export const lineHeight: Record<FontSizeToken, number> = {
  caption: 14,
  label: 16,
  footnote: 18,
  body: 20,
  callout: 21,
  subhead: 22,
  headline: 24,
  title3: 26,
  title2: 30,
  title1: 32,
  display: 38,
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

/** CSS box-shadow strings (RN 0.76+ `boxShadow` style). */
export const shadows = {
  card: '0 4px 16px rgba(18, 24, 38, 0.05)',
  raised: '0 6px 18px rgba(18, 24, 38, 0.08)',
  fab: '0 8px 20px rgba(29, 95, 166, 0.4)',
} as const;

export const motion = {
  fast: 150,
  base: 250,
  slow: 400,
  pressScale: 0.97,
} as const;

/** Minimum touch target (WCAG 2.5.8 / platform HIG). */
export const touchTarget = 44;

export const tokens = { colors, spacing, radii, fontSize, lineHeight, fontFamily, shadows, motion };
