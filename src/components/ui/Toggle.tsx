import * as Haptics from 'expo-haptics';

import { Switch } from '@/components/reusables/switch';

export interface ToggleProps {
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
  className?: string;
  testID?: string;
}

/**
 * React Native Reusables Switch in brand colours (52×32 track, 48px hit area,
 * sliding thumb). Keeps the RN Switch API (`value` / `onValueChange`) so call
 * sites read the same, and announces itself as a switch with its on/off state.
 */
export function Toggle({ value = false, onValueChange, disabled, ...props }: ToggleProps) {
  return (
    <Switch
      accessibilityRole="switch"
      checked={value}
      disabled={disabled}
      onCheckedChange={(next) => {
        Haptics.selectionAsync().catch(() => {});
        onValueChange?.(next);
      }}
      {...props}
    />
  );
}
