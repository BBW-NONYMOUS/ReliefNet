import { vars } from 'nativewind';

/**
 * gluestack-ui colour variables, set to the RELIEFNET palette from
 * src/theme/tokens.ts (RGB triplets, as gluestack expects). The Tailwind theme in
 * tailwind.config.js resolves the same names to literal hex values, so native
 * components never depend on these variables; they exist for the web provider,
 * `useGluestackColors()` and anything that reads `var(--primary)` directly.
 *
 * The app is light-only; the dark map mirrors light so a system dark scheme can
 * never flip the UI to an unreviewed palette.
 */
const light = {
  '--primary': '29 95 166', // #1D5FA6
  '--primary-foreground': '255 255 255',
  '--secondary': '228 237 249', // #E4EDF9 (primary-light)
  '--secondary-foreground': '29 95 166',
  '--background': '243 245 249', // #F3F5F9
  '--foreground': '18 24 38', // #121826
  '--card': '255 255 255',
  '--card-foreground': '18 24 38',
  '--popover': '255 255 255',
  '--popover-foreground': '18 24 38',
  '--muted': '234 238 244', // #EAEEF4
  '--muted-foreground': '95 104 122', // #5F687A
  '--accent': '234 238 244',
  '--accent-foreground': '18 24 38',
  '--destructive': '209 67 76', // #D1434C
  '--destructive-foreground': '255 255 255',
  '--success': '43 154 97', // #2B9A61
  '--warning': '217 138 11', // #D98A0B
  '--info': '45 127 211', // #2D7FD3
  '--border': '225 229 236', // #E1E5EC
  '--input': '225 229 236',
  '--ring': '29 95 166',
};

// Raw color values - update these and they sync everywhere
export const colors = {
  light,
  dark: { ...light },
};

// Config for nativewind vars() - used by provider
export const config = {
  light: vars(colors.light),
  dark: vars(colors.dark),
};
