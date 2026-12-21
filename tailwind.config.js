/**
 * Mirrors src/theme/tokens.ts. Edit both together — src/theme/__tests__/tokens.test.ts
 * fails if a value here drifts from the token file.
 *
 * The RELIEFNET tokens (primary, danger, card, text-secondary, rounded-card, text-body …)
 * are layered on top of Tailwind's default scales so the gluestack-ui components in
 * src/components/gluestack (which use `text-sm`, `rounded-md`, `h-9`, `bg-primary/90`,
 * `text-muted-foreground` …) resolve too. Metro inlines `rem` at 16px
 * (metro.config.js), so the default rem scales land on the same 4px grid as the px
 * tokens below.
 */

const defaultTheme = require('tailwindcss/defaultTheme');

const brand = {
  primary: '#1D5FA6',
  primaryDark: '#154A82',
  primaryLight: '#E4EDF9',
  danger: '#D1434C',
  dangerLight: '#FCE9EA',
  dangerInk: '#B32F38',
  warning: '#D98A0B',
  warningLight: '#FDF1DB',
  warningInk: '#8A5600',
  success: '#2B9A61',
  successLight: '#E1F4E9',
  successInk: '#1E7347',
  info: '#2D7FD3',
  infoInk: '#1A68B8',
  teal: '#0B7A76',
  tealLight: '#E0F2F1',
  bg: '#F3F5F9',
  card: '#FFFFFF',
  muted: '#EAEEF4',
  text: '#121826',
  textSecondary: '#5F687A',
  border: '#E1E5EC',
  inverse: '#FFFFFF',
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    colors: {
      transparent: 'transparent',
      white: '#FFFFFF',
      black: '#000000',

      // ── RELIEFNET tokens (see src/theme/tokens.ts) ───────────────────────
      primary: {
        DEFAULT: brand.primary,
        dark: brand.primaryDark,
        light: brand.primaryLight,
        foreground: brand.inverse,
      },
      danger: {
        DEFAULT: brand.danger,
        light: brand.dangerLight,
        ink: brand.dangerInk,
        foreground: brand.inverse,
      },
      warning: {
        DEFAULT: brand.warning,
        light: brand.warningLight,
        ink: brand.warningInk,
        foreground: brand.text,
      },
      success: {
        DEFAULT: brand.success,
        light: brand.successLight,
        ink: brand.successInk,
        foreground: brand.inverse,
      },
      info: { DEFAULT: brand.info, ink: brand.infoInk, foreground: brand.inverse },
      teal: { DEFAULT: brand.teal, light: brand.tealLight },
      bg: brand.bg,
      card: { DEFAULT: brand.card, foreground: brand.text },
      muted: { DEFAULT: brand.muted, foreground: brand.textSecondary },
      text: { DEFAULT: brand.text, secondary: brand.textSecondary },
      border: brand.border,
      inverse: brand.inverse,

      // ── gluestack-ui semantic colours (shadcn-style names) ───────────────
      background: { DEFAULT: brand.bg },
      foreground: brand.text,
      popover: { DEFAULT: brand.card, foreground: brand.text },
      secondary: { DEFAULT: brand.primaryLight, foreground: brand.primary },
      accent: { DEFAULT: brand.muted, foreground: brand.text },
      destructive: { DEFAULT: brand.danger, foreground: brand.inverse },
      input: brand.border,
      ring: brand.primary,
      error: { DEFAULT: brand.danger, foreground: brand.inverse },
      indicator: { primary: brand.primary, info: brand.info, error: brand.danger },
      typography: {
        DEFAULT: brand.text,
        950: brand.text,
        white: '#FFFFFF',
        gray: '#D4D4D4',
        black: '#181718',
      },
      // Legacy gluestack palette hooks used by a few component variants.
      yellow: { 500: brand.warning },
      green: { 500: brand.success },
      red: { 500: brand.danger },
      blue: { 500: brand.info },
    },
    spacing: {
      ...defaultTheme.spacing,
      0: '0px',
      px: '1px',
      0.5: '2px',
      1: '4px',
      1.5: '6px',
      2: '8px',
      2.5: '10px',
      3: '12px',
      3.5: '14px',
      4: '16px',
      5: '20px',
      6: '24px',
      7: '28px',
      8: '32px',
      10: '40px',
      11: '44px',
      12: '48px',
      14: '56px',
      16: '64px',
      20: '80px',
      24: '96px',
    },
    borderRadius: {
      ...defaultTheme.borderRadius,
      none: '0px',
      xs: '6px',
      sm: '8px',
      input: '12px',
      field: '16px',
      card: '22px',
      pill: '999px',
      full: '9999px',
    },
    fontSize: {
      ...defaultTheme.fontSize,
      '2xs': ['10px', '14px'],
      caption: ['11px', '14px'],
      label: ['12px', '16px'],
      footnote: ['13px', '18px'],
      body: ['14px', '20px'],
      callout: ['15px', '21px'],
      subhead: ['16px', '22px'],
      headline: ['18px', '24px'],
      title3: ['20px', '26px'],
      title2: ['24px', '30px'],
      title1: ['26px', '32px'],
      display: ['32px', '38px'],
    },
    fontFamily: {
      // gluestack `font-body` / `font-heading` / `font-sans` → Inter.
      sans: ['Inter_400Regular'],
      body: ['Inter_400Regular'],
      heading: ['Inter_700Bold'],
      // RELIEFNET weight families (declared last so `font-semibold` wins over `font-body`).
      regular: ['Inter_400Regular'],
      medium: ['Inter_500Medium'],
      semibold: ['Inter_600SemiBold'],
      bold: ['Inter_700Bold'],
    },
    extend: {
      fontWeight: { extrablack: '950' },
      letterSpacing: {
        xs: '-0.4px',
        sm: '-0.2px',
        md: '0px',
        lg: '0.2px',
        xl: '0.4px',
        '2xl': '0.8px',
      },
      boxShadow: {
        card: '0 4px 16px rgba(18, 24, 38, 0.05)',
        raised: '0 6px 18px rgba(18, 24, 38, 0.08)',
        fab: '0 8px 20px rgba(29, 95, 166, 0.4)',
        xs: '0 1px 2px rgba(18, 24, 38, 0.05)',
        'hard-1': '-2px 2px 8px 0px rgba(38, 38, 38, 0.20)',
        'hard-2': '0px 3px 10px 0px rgba(38, 38, 38, 0.20)',
        'hard-3': '2px 2px 8px 0px rgba(38, 38, 38, 0.20)',
        'hard-4': '0px -3px 10px 0px rgba(38, 38, 38, 0.20)',
        'hard-5': '0px 2px 10px 0px rgba(38, 38, 38, 0.10)',
        'soft-1': '0px 0px 10px rgba(38, 38, 38, 0.1)',
        'soft-2': '0px 0px 20px rgba(38, 38, 38, 0.2)',
        'soft-3': '0px 0px 30px rgba(38, 38, 38, 0.1)',
        'soft-4': '0px 0px 40px rgba(38, 38, 38, 0.1)',
      },
    },
  },
  plugins: [],
};
