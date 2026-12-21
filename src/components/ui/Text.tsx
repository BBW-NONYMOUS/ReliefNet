import { forwardRef } from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { cn } from '@/lib/cn';
import type { FontSizeToken, FontWeightToken } from '@/theme/tokens';

export type TextTone =
  | 'default'
  | 'secondary'
  | 'primary'
  | 'danger'
  | 'success'
  | 'warning'
  | 'inverse'
  | 'inverseSecondary'
  | 'inherit';

export interface TextProps extends RNTextProps {
  /** Type-scale step from tokens.fontSize. Default `body` (16px). */
  variant?: FontSizeToken;
  weight?: FontWeightToken;
  tone?: TextTone;
  /**
   * Use the display face (Plus Jakarta Sans 800) for titles and headings.
   * `weight` is ignored; `bold` picks the 700 cut instead.
   */
  display?: boolean | 'bold';
  className?: string;
}

const variantClass: Record<FontSizeToken, string> = {
  caption: 'text-caption',
  label: 'text-label',
  footnote: 'text-footnote',
  body: 'text-body',
  callout: 'text-callout',
  subhead: 'text-subhead',
  headline: 'text-headline',
  title3: 'text-title3',
  title2: 'text-title2',
  title1: 'text-title1',
  display: 'text-display',
};

const weightClass: Record<FontWeightToken, string> = {
  regular: 'font-regular',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

const toneClass: Record<TextTone, string> = {
  default: 'text-text',
  secondary: 'text-text-secondary',
  primary: 'text-primary',
  danger: 'text-danger-ink',
  success: 'text-success-ink',
  warning: 'text-warning-ink',
  inverse: 'text-inverse',
  inverseSecondary: 'text-inverse-secondary',
  inherit: '',
};

/**
 * The only text primitive. Screens never set font size, family or colour
 * directly — they pick a variant, weight and tone. Scales with Dynamic Type.
 */
export const Text = forwardRef<RNText, TextProps>(function Text(
  { variant = 'body', weight = 'regular', tone = 'default', display, className, ...props },
  ref,
) {
  return (
    <RNText
      ref={ref}
      className={cn(
        variantClass[variant],
        display ? (display === 'bold' ? 'font-display-bold' : 'font-display') : weightClass[weight],
        toneClass[tone],
        className,
      )}
      {...props}
    />
  );
});
