import { Pressable, View } from 'react-native';

import { Checkbox as RNRCheckbox } from '@/components/reusables/checkbox';
import { FADE_IN, AnimatedView } from '@/lib/motion';
import { cn } from '@/lib/utils';

import { Text } from './Text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  error?: string;
  className?: string;
  /** Override the label style (e.g. larger text for legal consent). */
  labelClassName?: string;
  testID?: string;
}

/**
 * React Native Reusables Checkbox (24px box, the check pops in) with a wrapping
 * label. The whole row is the touch target and the accessible checkbox; the
 * box itself is decorative so screen readers announce one control.
 */
export function Checkbox({
  checked,
  onChange,
  label,
  error,
  className,
  labelClassName,
  testID,
}: CheckboxProps) {
  return (
    <View className={cn('gap-1', className)}>
      <Pressable
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        accessibilityHint={error}
        onPress={() => onChange(!checked)}
        className="min-h-11 flex-row items-center gap-3"
      >
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <RNRCheckbox
            checked={checked}
            onCheckedChange={onChange}
            accessible={false}
            iconSize={16}
            className={cn(
              'size-6 rounded-md border-2 border-text-secondary bg-card',
              error && !checked && 'border-danger',
            )}
            checkedClassName="border-primary"
          />
        </View>
        <Text
          variant="label"
          tone="secondary"
          className={cn('flex-1 text-[13px] leading-[18px]', labelClassName)}
        >
          {label}
        </Text>
      </Pressable>
      {error ? (
        <AnimatedView entering={FADE_IN}>
          <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        </AnimatedView>
      ) : null}
    </View>
  );
}
