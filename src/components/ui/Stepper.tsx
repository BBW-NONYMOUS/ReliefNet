import { View } from 'react-native';

import { t } from '@/i18n';
import { cn } from '@/lib/cn';

import { Text } from './Text';

export interface StepperProps {
  /** 1-based current step. */
  step: number;
  total: number;
  label: string;
  className?: string;
  testID?: string;
}

/** "Donation type & delivery · Step 1 of 3" with segmented progress. */
export function Stepper({ step, total, label, className, testID }: StepperProps) {
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${label}. ${t('common.stepOf', { n: step, total })}`}
      className={cn('gap-1.5', className)}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="footnote" weight="semibold" className="flex-1">
          {label}
        </Text>
        <Text variant="footnote" tone="secondary">
          {t('common.stepOf', { n: step, total })}
        </Text>
      </View>
      <View className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            className={cn('h-1 flex-1 rounded-pill', i < step ? 'bg-primary' : 'bg-muted')}
          />
        ))}
      </View>
    </View>
  );
}
