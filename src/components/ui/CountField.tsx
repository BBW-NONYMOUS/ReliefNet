import { View } from 'react-native';

import { QuantityStepper } from './QuantityStepper';
import { Text } from './Text';

export interface CountFieldProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max?: number;
  error?: string;
  onChange: (n: number) => void;
  testID?: string;
}

/** Labelled −/+ counter row (household members, vulnerable members). */
export function CountField({
  label,
  hint,
  value,
  min,
  max = 50,
  error,
  onChange,
  testID,
}: CountFieldProps) {
  return (
    <View className="gap-1" testID={testID}>
      <View className="min-h-14 flex-row items-center gap-3 rounded-field border border-border bg-card py-1.5 pl-4 pr-1.5">
        <View className="flex-1">
          <Text variant="body" weight="medium">
            {label}
          </Text>
          {hint ? (
            <Text variant="label" tone="secondary">
              {hint}
            </Text>
          ) : null}
        </View>
        <QuantityStepper label={label} value={value} min={min} max={max} onChange={onChange} />
      </View>
      {error ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
