import { colors, fontFamily, fontSize, lineHeight, radii, shadows, spacing } from '../tokens';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwind = require('../../../tailwind.config.js');
const theme = tailwind.theme;

/** Resolve a token name like `primary-light` or `text-secondary` in the Tailwind colour tree. */
function twColor(name: string): string | undefined {
  if (typeof theme.colors[name] === 'string') return theme.colors[name];
  const [group, ...rest] = name.split('-');
  const entry = theme.colors[group!];
  if (!entry || typeof entry === 'string') return undefined;
  return rest.length ? entry[rest.join('-')] : entry.DEFAULT;
}

const px = (n: number) => `${n}px`;

describe('tailwind.config.js mirrors src/theme/tokens.ts', () => {
  it.each(Object.entries(colors))('colour %s', (name, value) => {
    expect(twColor(name)).toBe(value);
  });

  it.each(Object.entries(spacing))('spacing %s', (key, value) => {
    expect(theme.spacing[key]).toBe(px(value));
  });

  it.each(Object.entries(radii))('radius %s', (key, value) => {
    expect(theme.borderRadius[key]).toBe(px(value));
  });

  it.each(Object.entries(fontSize))('font size %s', (key, value) => {
    const k = key as keyof typeof fontSize;
    expect(theme.fontSize[k]).toEqual([px(value), px(lineHeight[k])]);
  });

  it.each(Object.entries(fontFamily))('font family %s', (key, value) => {
    expect(theme.fontFamily[key]).toEqual([value]);
  });

  it.each(Object.entries(shadows))('shadow %s', (key, value) => {
    expect(theme.extend.boxShadow[key]).toBe(value);
  });
});

/** WCAG 2.x relative luminance contrast. */
function contrast(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a! + 0.05) / (b! + 0.05);
}

describe('text colour pairs meet WCAG AA (4.5:1)', () => {
  const pairs: [string, keyof typeof colors, keyof typeof colors][] = [
    ['body text on bg', 'text', 'bg'],
    ['secondary text on card', 'text-secondary', 'card'],
    ['secondary text on bg', 'text-secondary', 'bg'],
    ['secondary text on muted', 'text-secondary', 'muted'],
    ['danger text on card', 'danger', 'card'],
    ['white on primary', 'inverse', 'primary'],
    ['white on primary-dark', 'inverse', 'primary-dark'],
    ['white on danger', 'inverse', 'danger'],
    ['Pending badge', 'warning-ink', 'warning-light'],
    ['Verified badge', 'primary', 'primary-light'],
    ['Ongoing badge', 'info-ink', 'primary-light'],
    ['Completed badge', 'success-ink', 'success-light'],
    ['Rejected badge', 'danger-ink', 'danger-light'],
    ['Priority badge', 'text', 'warning'],
  ];
  it.each(pairs)('%s', (_label, fg, bg) => {
    expect(contrast(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
