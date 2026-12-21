import { View } from 'react-native';

import { Heading } from '@/components/gluestack/heading';
import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface StatCardProps {
  value: string;
  label: string;
  variant?: 'primary' | 'danger' | 'outlined' | 'glass';
  size?: 'md' | 'sm';
  className?: string;
  testID?: string;
}

const box = {
  primary: 'bg-primary border-primary',
  danger: 'bg-danger border-danger',
  outlined: 'bg-card border-border shadow-xs',
  glass: 'bg-white/15 border-white/25',
} as const;

/** gluestack card tile: big number + label. Filled (primary/danger), outlined, or glass on the hero. */
export function StatCard({
  value,
  label,
  variant = 'outlined',
  size = 'md',
  className,
  testID,
}: StatCardProps) {
  const inverse = variant !== 'outlined';
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${value} ${label}`}
      className={cn(
        'flex-1 rounded-xl border',
        size === 'md' ? 'px-3.5 py-3' : 'px-2.5 py-2',
        box[variant],
        className,
      )}
    >
      <Heading
        size={size === 'md' ? 'xl' : 'sm'}
        className={cn(
          'font-bold',
          size === 'md' ? 'text-[24px] leading-[30px]' : 'text-[16px] leading-[22px]',
          inverse ? 'text-inverse' : 'text-text',
        )}
        style={{ fontVariant: ['tabular-nums'] }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Heading>
      <Text
        variant="label"
        tone={inverse ? 'inverse' : 'secondary'}
        className={inverse ? 'opacity-90' : undefined}
      >
        {label}
      </Text>
    </View>
  );
}
