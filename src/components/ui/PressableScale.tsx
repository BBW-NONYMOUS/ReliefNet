import { forwardRef } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale, withClassName } from '@/lib/motion';

const AnimatedPressable = withClassName(Animated.createAnimatedComponent(Pressable));

export interface PressableScaleProps extends PressableProps {
  className?: string;
}

/**
 * Pressable that scales to 0.97 while held — the card press feedback.
 * Falls back to an opacity dip when the OS asks for reduced motion.
 */
export const PressableScale = forwardRef<View, PressableScaleProps>(function PressableScale(
  { onPressIn, onPressOut, style, disabled, ...props },
  ref,
) {
  const press = usePressScale();

  return (
    <AnimatedPressable
      ref={ref}
      disabled={disabled}
      pressRetentionOffset={16}
      onPressIn={(e) => {
        press.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        press.onPressOut();
        onPressOut?.(e);
      }}
      style={[press.style, style as object]}
      {...props}
    />
  );
});
