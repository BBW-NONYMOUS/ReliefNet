import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button as RNRButton } from '@/components/reusables/button';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Used in "Increase {label}" accessibility labels. */
  label: string;
  className?: string;
  testID?: string;
}

/** − value + control built from React Native Reusables ghost icon buttons. The value is also typeable for large quantities. */
export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  label,
  className,
  testID,
}: QuantityStepperProps) {
  // Text being typed. Clamping on every keystroke would turn a cleared field into `min`
  // (backspace "5" → "1", then type "3" → "13"), so typing commits only in-range values
  // and the field is clamped once on blur.
  const [typed, setTyped] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  const set = (next: number) => {
    setTyped(null);
    const clamped = clamp(next);
    if (clamped !== value) {
      Haptics.selectionAsync().catch(() => {});
      onChange(clamped);
    }
  };

  const btn = (dir: -1 | 1) => {
    const disabled = dir < 0 ? value <= min : value >= max;
    return (
      <RNRButton
        variant="ghost"
        size="icon"
        accessibilityRole="button"
        accessibilityLabel={t(dir < 0 ? 'common.decrease' : 'common.increase', { label })}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => set(value + dir * step)}
        className="h-11 w-11 rounded-full active:bg-primary-light sm:h-11 sm:w-11"
      >
        <Icon name={dir < 0 ? 'minus' : 'plus'} size={18} color="primary" strokeWidth={2.5} />
      </RNRButton>
    );
  };

  return (
    <View
      testID={testID}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))
      }
      className={cn('flex-row items-center rounded-full border border-border bg-card', className)}
    >
      {btn(-1)}
      <TextInput
        value={typed ?? String(value)}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '');
          setTyped(digits);
          const n = Number(digits);
          if (digits && n >= min && n <= max && n !== value) onChange(n);
        }}
        onBlur={() => {
          if (typed === null) return;
          const n = clamp(Number(typed || 0));
          if (n !== value) onChange(n);
          setTyped(null);
        }}
        keyboardType="number-pad"
        selectTextOnFocus
        selectionColor={colors.primary}
        accessibilityLabel={label}
        className="min-w-10 text-center font-semibold text-callout text-text"
        style={{ fontVariant: ['tabular-nums'] }}
      />
      {btn(1)}
    </View>
  );
}
