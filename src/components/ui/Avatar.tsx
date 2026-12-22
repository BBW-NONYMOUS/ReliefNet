import { Text as RNText, View } from 'react-native';

import {
  Avatar as RNRAvatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/reusables/avatar';
import { cn } from '@/lib/utils';

export type AvatarSize = 32 | 44 | 56 | 64;

export interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: AvatarSize;
  online?: boolean;
  /** Ring for avatars sitting on the primary hero. */
  ring?: boolean;
  className?: string;
  testID?: string;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !/^(de|dela|del|los|la|y)$/i.test(w))
    .map((w) => w[0]!.toUpperCase())
    .slice(0, 2)
    .join('');
}

/**
 * Two warm/cool gradients from the prototype, picked by name so a person always
 * gets the same colour.
 */
const gradients = [
  'linear-gradient(135deg, #FFB74D, #C62828)',
  'linear-gradient(135deg, #42A5F5, #2E7D32)',
  'linear-gradient(135deg, #1E88E5, #0D47A1)',
];

const fontClass = {
  32: 'font-bold text-[12px] leading-4',
  44: 'font-bold text-[15px] leading-[21px]',
  56: 'font-bold text-[18px] leading-6',
  64: 'font-display text-[24px] leading-[30px]',
} as const;

/**
 * React Native Reusables Avatar with the RELIEFNET initials gradient fallback.
 * The fallback also covers a photo that fails to load.
 */
export function Avatar({ name, uri, size = 44, online, ring, className, testID }: AvatarProps) {
  const hash = [...name].reduce((h, c) => h + c.charCodeAt(0), 0);
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      className={cn('relative', className)}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        boxShadow: ring ? '0 0 0 3px rgba(255, 255, 255, 0.35)' : undefined,
      }}
    >
      <RNRAvatar alt={name} className="size-full bg-muted">
        {uri ? <AvatarImage source={{ uri }} /> : null}
        <AvatarFallback
          style={{ experimental_backgroundImage: gradients[hash % gradients.length] }}
        >
          <RNText
            className={cn('text-inverse', fontClass[size])}
            maxFontSizeMultiplier={1.2}
            importantForAccessibility="no"
          >
            {initials(name)}
          </RNText>
        </AvatarFallback>
      </RNRAvatar>
      {online ? (
        <View
          className="absolute bottom-0 right-0 rounded-full border-2 border-card bg-success"
          style={{ width: size / 4 + 4, height: size / 4 + 4 }}
        />
      ) : null}
    </View>
  );
}
