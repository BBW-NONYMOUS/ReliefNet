import { SegmentedControlPresets } from "./presets";

type SegmentedControlPreset = keyof typeof SegmentedControlPresets;

interface ISegmentedControl {
  children: React.ReactNode;
  onChange: (index: number) => void;
  currentIndex: number;
  readonly preset?: SegmentedControlPreset;
  readonly segmentedControlBackgroundColor?: string;
  readonly activeSegmentBackgroundColor?: string;
  readonly paddingVertical?: number;
  readonly dividerColor?: string;
  readonly borderRadius?: number;
  readonly disableScaleEffect?: boolean;
  /** Total width of the control. Defaults to the screen width minus 32. */
  readonly width?: number;
  /** RELIEFNET: extra props (testID, a11y role/state) for segment i. */
  readonly getSegmentProps?: (index: number) => Partial<import("react-native").TouchableOpacityProps>;
  /** RELIEFNET: props for the outer view (testID, accessibilityRole). */
  readonly containerProps?: Partial<import("react-native").ViewProps>;
  /** RELIEFNET: haptic on tap (Light by default in the facade). */
  readonly hapticStyle?: import("expo-haptics").ImpactFeedbackStyle;
}

export { ISegmentedControl, SegmentedControlPreset };
