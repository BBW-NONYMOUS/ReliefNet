import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { RollingCounter } from '@/components/reacticx/organisms/rolling-counter';
import { Text as RNRText } from '@/components/reusables/text';
import { Text } from '@/components/ui';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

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
  outlined: 'bg-card border-border',
  glass: 'bg-white/15 border-white/25',
} as const;

/** Display-face metrics per size: line box, digit cell, font size. */
const metrics = {
  md: { height: 28, width: 14, fontSize: 22, text: 'text-[22px] leading-7' },
  sm: { height: 22, width: 10, fontSize: 16, text: 'text-[16px] leading-[22px]' },
} as const;

/** "₱1.2M" → ["₱", 1, ".2M"]; values without a leading digit run don't roll. */
function splitNumber(value: string): [string, number, string] | null {
  const m = /^(\D*)(\d{1,9})(.*)$/.exec(value);
  return m ? [m[1] ?? '', Number(m[2]), m[3] ?? ''] : null;
}

/**
 * Stat tile: big number + label. The number's leading digits roll up from
 * zero with the Reacticx rolling counter (static under reduced motion).
 * Filled (primary/danger), outlined, or glass on the hero.
 */
export function StatCard({
  value,
  label,
  variant = 'outlined',
  size = 'md',
  className,
  testID,
}: StatCardProps) {
  const reduced = useReducedMotion();
  const inverse = variant !== 'outlined';
  const m = metrics[size];
  const color = inverse ? colors.inverse : colors.primary;
  const parts = splitNumber(value);

  // Paint 0 first, then roll to the real number on the next frame.
  const target = parts?.[1] ?? 0;
  const [rolled, setRolled] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setRolled(target));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const textClass = cn(
    'font-display',
    m.text,
    inverse ? 'text-inverse' : 'text-primary',
  );

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${value} ${label}`}
      className={cn(
        'flex-1 rounded-card border',
        size === 'md' ? 'px-3.5 py-3' : 'px-2.5 py-2',
        box[variant],
        className,
      )}
    >
      {parts && !reduced ? (
        <View className="flex-row items-center" importantForAccessibility="no-hide-descendants">
          {parts[0] ? <RNRText className={textClass}>{parts[0]}</RNRText> : null}
          <RollingCounter
            value={rolled}
            height={m.height}
            width={m.width}
            fontSize={m.fontSize}
            color={color}
            digitStyle={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontWeight: 'normal' }}
          />
          {parts[2] ? (
            <RNRText className={textClass} numberOfLines={1}>
              {parts[2]}
            </RNRText>
          ) : null}
        </View>
      ) : (
        <RNRText
          className={textClass}
          style={{ fontVariant: ['tabular-nums'] }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </RNRText>
      )}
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
