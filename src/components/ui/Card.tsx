import { type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { Card as RNRCard, cardBase } from '@/components/reusables/card';
import { cn } from '@/lib/utils';

import { PressableScale } from './PressableScale';

export interface CardProps extends ViewProps {
  /** flat = muted fill, no border/shadow (summaries, notes). */
  variant?: 'default' | 'flat';
  onPress?: () => void;
  accessibilityLabel?: string;
  className?: string;
  children: ReactNode;
}

/**
 * React Native Reusables Card surface: 12px radius, 1px border, soft shadow.
 * Pressable cards get the 0.97 press scale.
 */
export function Card({
  variant = 'default',
  onPress,
  className,
  children,
  style,
  ...props
}: CardProps) {
  // `flat` keeps the (static) shadow class but zeroes it, so switching variants
  // never adds a shadow utility after mount (that remounts the view in NativeWind).
  const variantClass = variant === 'flat' && 'border-0 bg-muted shadow-none';
  if (onPress) {
    return (
      <PressableScale
        accessibilityRole="button"
        onPress={onPress}
        className={cn(cardBase, variantClass, className)}
        style={style as object}
        {...props}
      >
        {children}
      </PressableScale>
    );
  }
  return (
    <RNRCard className={cn(variantClass, className)} style={style} {...props}>
      {children}
    </RNRCard>
  );
}

export interface MediaCardProps extends Omit<CardProps, 'variant'> {
  /** Image slot rendered edge-to-edge on top. */
  media: ReactNode;
  mediaHeight?: number;
}

/** Card with an image slot on top and padded body below. */
export function MediaCard({
  media,
  mediaHeight = 120,
  onPress,
  className,
  children,
  style,
  ...props
}: MediaCardProps) {
  const body = (
    <>
      <View style={{ height: mediaHeight }} className="overflow-hidden bg-muted">
        {media}
      </View>
      <View className="gap-2 px-4 pb-4 pt-3.5">{children}</View>
    </>
  );
  const cls = cn(cardBase, 'gap-0 overflow-hidden p-0', className);
  return onPress ? (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      className={cls}
      style={style as object}
      {...props}
    >
      {body}
    </PressableScale>
  ) : (
    <View className={cls} style={style} {...props}>
      {body}
    </View>
  );
}
