import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from "react-native";

export interface SearchBarColors {
  field: string;
  border: string;
  focusBorder: string;
  text: string;
  placeholder: string;
  tint: string;
}

export interface SearchBarProps {
  /** Controlled text. */
  value?: string;
  onChangeText?: (text: string) => void;
  /** @default "Search" */
  placeholder?: string;
  /** Called after Clear or Cancel empties the field. */
  onClear?: () => void;
  /** Called when Cancel closes the search. */
  onSearchDone?: () => void;
  /** Called when the field gains focus. */
  onSearchMount?: () => void;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  renderLeadingIcons?: () => React.ReactNode;
  /** Content of the clear button (shown while there is text). */
  renderTrailingIcons?: () => React.ReactNode;
  /** @default "Cancel" */
  cancelLabel?: string;
  /** @default 76 */
  cancelButtonWidth?: number;
  /** Centre the icon + placeholder while idle. @default true */
  centerWhenUnfocused?: boolean;
  /** @default 48 */
  height?: number;
  /** @default 999 (pill) */
  radius?: number;
  colors?: Partial<SearchBarColors>;
  /** Passed to the TextInput (testID, accessibility, keyboard…). `clearLabel` labels the clear button. */
  inputProps?: Omit<TextInputProps, "value" | "onChangeText" | "style"> & { clearLabel?: string };
  /** Jump instead of spring (OS reduce-motion setting). */
  reduceMotion?: boolean;
}
