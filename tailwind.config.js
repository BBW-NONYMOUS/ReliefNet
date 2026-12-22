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
  primary: '#1565C0',
  primaryDark: '#0D47A1',
  primaryLight: '#E3F0FC',
  danger: '#C62828',
  dangerLight: '#FFEBEE',
  dangerInk: '#B71C1C',
  warning: '#FF8F00',
  warningLight: '#FFF3E0',
  warningInk: '#8A4B00',
  success: '#2E7D32',
  successLight: '#E8F5E9',
  successInk: '#1B5E20',
  info: '#1E88E5',
  infoInk: '#0D47A1',
  cta: '#FF8F00',
  ctaInk: '#1F1300',
  ctaPressed: '#FFB74D',
  priorityLight: '#FFEDD5',
  priorityInk: '#9A3412',
  neutralLight: '#F1F3F5',
  neutralInk: '#374151',
  teal: '#0B7A76',
  tealLight: '#E0F2F1',
  bg: '#F4F7FB',
  card: '#FFFFFF',
  muted: '#EEF2F6',
  text: '#0F172A',
  textSecondary: '#475569',
  border: '#D5DCE5',
  borderStrong: '#848FA0',
  inverse: '#FFFFFF',
  inverseSecondary: '#DCE8F5',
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
      cta: { DEFAULT: brand.cta, ink: brand.ctaInk, pressed: brand.ctaPressed },
      priority: { light: brand.priorityLight, ink: brand.priorityInk },
      neutral: { light: brand.neutralLight, ink: brand.neutralInk },
      teal: { DEFAULT: brand.teal, light: brand.tealLight },
      bg: brand.bg,
      card: { DEFAULT: brand.card, foreground: brand.text },
      muted: { DEFAULT: brand.muted, foreground: brand.textSecondary },
      text: { DEFAULT: brand.text, secondary: brand.textSecondary },
      border: { DEFAULT: brand.border, strong: brand.borderStrong },
      inverse: { DEFAULT: brand.inverse, secondary: brand.inverseSecondary },

      // ── gluestack-ui semantic colours (shadcn-style names) ───────────────
      background: { DEFAULT: brand.bg },
      foreground: brand.text,
      popover: { DEFAULT: brand.card, foreground: brand.text },
      secondary: { DEFAULT: brand.primaryLight, foreground: brand.primary },
      accent: { DEFAULT: brand.muted, foreground: brand.text },
      destructive: { DEFAULT: brand.danger, foreground: brand.inverse },
      input: brand.borderStrong,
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
      input: '8px',
      field: '8px',
      card: '12px',
      sheet: '20px',
      pill: '999px',
      full: '9999px',
    },
    fontSize: {
      ...defaultTheme.fontSize,
      '2xs': ['10px', '14px'],
      caption: ['12px', '16px'],
      label: ['13px', '18px'],
      footnote: ['14px', '20px'],
      body: ['16px', '22px'],
      callout: ['16px', '22px'],
      subhead: ['17px', '24px'],
      headline: ['18px', '24px'],
      title3: ['20px', '26px'],
      title2: ['24px', '30px'],
      title1: ['28px', '34px'],
      display: ['36px', '42px'],
    },
    fontFamily: {
      // gluestack `font-body` / `font-heading` / `font-sans` → Inter.
      sans: ['Inter_400Regular'],
      body: ['Inter_400Regular'],
      heading: ['PlusJakartaSans_800ExtraBold'],
      // Display face for titles (see displayFamily in tokens.ts).
      display: ['PlusJakartaSans_800ExtraBold'],
      'display-bold': ['PlusJakartaSans_700Bold'],
      // RELIEFNET weight families (declared last so `font-semibold` wins over `font-body`).
      regular: ['Inter_400Regular'],
      medium: ['Inter_500Medium'],
      semibold: ['Inter_600SemiBold'],
      bold: ['Inter_700Bold'],
    },
    extend: {
      // React Native Reusables accordion (web) open/close.
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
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
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
        raised: '0 4px 12px rgba(15, 23, 42, 0.08)',
        fab: '0 6px 16px rgba(255, 143, 0, 0.35)',
        xs: '0 1px 2px rgba(15, 23, 42, 0.04)',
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
  // tailwindcss-animate: enter/exit classes used by React Native Reusables overlays (web).
  plugins: [require('tailwindcss-animate')],
};
