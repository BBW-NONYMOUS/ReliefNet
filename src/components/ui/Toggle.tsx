import type { SwitchProps } from 'react-native';

import { Switch } from '@/components/gluestack/switch';
import { colors } from '@/theme/tokens';

export interface ToggleProps extends Omit<SwitchProps, 'trackColor' | 'thumbColor'> {
  accessibilityLabel: string;
  testID?: string;
}

/**
 * gluestack-ui Switch (the platform control) in brand colours, keeping the
 * native haptics and accessibility rather than a hand-drawn toggle.
 */
export function Toggle({ disabled, ...props }: ToggleProps) {
  return (
    <Switch
      accessibilityRole="switch"
      isDisabled={disabled}
      trackColor={{ false: colors['border-strong'], true: colors.primary }}
      thumbColor={process.env.EXPO_OS === 'android' ? colors.card : undefined}
      ios_backgroundColor={colors['border-strong']}
      {...props}
    />
  );
}
