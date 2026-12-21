import { View } from 'react-native';

import {
  Checkbox as GSCheckbox,
  CheckboxIcon,
  CheckboxIndicator,
  CheckboxLabel,
} from '@/components/gluestack/checkbox';
import { CheckIcon } from '@/components/gluestack/icon';
import { cn } from '@/lib/cn';
import { AnimatedView, FADE_IN, popIn } from '@/lib/motion';

import { Text } from './Text';

const CHECK_POP = popIn();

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

/** gluestack-ui Checkbox with a 24px indicator and a wrapping label; the check pops in. */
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
      <GSCheckbox
        testID={testID}
        value={label}
        isChecked={checked}
        isInvalid={Boolean(error)}
        onChange={(next: boolean) => onChange(next)}
        accessibilityLabel={label}
        accessibilityHint={error}
        className="min-h-11 items-center gap-3"
      >
        <CheckboxIndicator
          className={cn(
            'h-6 w-6 rounded-md border-2 border-text-secondary bg-card shadow-none',
            'data-[checked=true]:border-primary data-[checked=true]:bg-primary',
            'data-[invalid=true]:border-danger',
          )}
        >
          {checked ? (
            <AnimatedView entering={CHECK_POP}>
              <CheckboxIcon as={CheckIcon} className="h-4 w-4 text-inverse" />
            </AnimatedView>
          ) : null}
        </CheckboxIndicator>
        <CheckboxLabel
          className={cn(
            'flex-1 font-regular text-[13px] leading-[18px] text-text-secondary',
            labelClassName,
          )}
        >
          {label}
        </CheckboxLabel>
      </GSCheckbox>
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
