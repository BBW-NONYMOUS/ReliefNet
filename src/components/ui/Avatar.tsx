import {
  Avatar as GSAvatar,
  AvatarBadge,
  AvatarFallbackText,
  AvatarImage,
} from '@/components/gluestack/avatar';
import { cn } from '@/lib/cn';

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
  32: 'text-[12px] leading-4',
  44: 'text-[15px] leading-[21px]',
  56: 'text-[18px] leading-6',
  64: 'font-display text-[24px] leading-[30px]',
} as const;

/** gluestack-ui Avatar with the RELIEFNET initials gradient fallback. */
export function Avatar({ name, uri, size = 44, online, ring, className, testID }: AvatarProps) {
  const hash = [...name].reduce((h, c) => h + c.charCodeAt(0), 0);
  // gluestack takes the first letter of each word; feed it the filtered initials.
  const fallback = initials(name).split('').join(' ');
  return (
    <GSAvatar
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      className={cn('bg-muted', className)}
      style={{
        width: size,
        height: size,
        experimental_backgroundImage: uri ? undefined : gradients[hash % gradients.length],
        boxShadow: ring ? '0 0 0 3px rgba(255, 255, 255, 0.35)' : undefined,
      }}
    >
      {uri ? (
        <AvatarImage source={{ uri }} alt={name} />
      ) : (
        <AvatarFallbackText
          className={cn('font-bold text-inverse', fontClass[size])}
          maxFontSizeMultiplier={1.2}
        >
          {fallback}
        </AvatarFallbackText>
      )}
      {online ? (
        <AvatarBadge
          className="border-2 border-card bg-success"
          style={{ width: size / 4, height: size / 4 }}
        />
      ) : null}
    </GSAvatar>
  );
}
