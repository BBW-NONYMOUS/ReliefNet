import { cssInterop } from 'nativewind';
import {
  createElement,
  forwardRef,
  useCallback,
  useMemo,
  type ComponentType,
  type RefAttributes,
} from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  Keyframe,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

/**
 * Shared motion vocabulary. Everything runs on the UI thread (Reanimated), and
 * every entrance degrades to a plain fade when the OS asks for reduced motion.
 */

/** Strong ease-out: entering, responding to a press. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Moving across the screen (reflow, sliding indicators). */
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/** Gap between staggered blocks; the cap keeps long forms from trickling in. */
export const STAGGER_MS = 45;
const MAX_STAGGER_STEPS = 8;
const ENTER_MS = 300;

/** Siblings slide (not jump) when a block above them grows, shrinks or unmounts. */
export const REFLOW = LinearTransition.duration(motion.base).easing(EASE_IN_OUT);
export const FADE_IN = FadeIn.duration(motion.fast).easing(EASE_OUT);
export const FADE_OUT = FadeOut.duration(motion.fast - 30).easing(EASE_OUT);

/**
 * Small marks appearing (check marks, status icons): 60% → 100% with a fade.
 * A factory because Keyframe builders mutate in place; call at module scope.
 */
export function popIn(delay = 0) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ scale: 0.6 }] },
    100: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT },
  })
    .duration(220)
    .delay(delay);
}

/**
 * First-paint entrance for the `index`-th block on a screen: fade + 12px rise,
 * staggered. Returns a memoized builder for `entering`.
 */
export function useEnter(index = 0, baseDelay = 0) {
  const reduced = useReducedMotion();
  return useMemo(() => {
    const delay = baseDelay + Math.min(index, MAX_STAGGER_STEPS) * STAGGER_MS;
    if (reduced) return FadeIn.duration(ENTER_MS).easing(EASE_OUT).delay(delay);
    return FadeInDown.duration(ENTER_MS)
      .easing(EASE_OUT)
      .delay(delay)
      .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] });
  }, [index, baseDelay, reduced]);
}

/**
 * Press feedback for anything button-like: scale to 0.97 on press-in (100ms),
 * back on release (150ms). Reduced motion swaps the scale for an opacity dip.
 */
export function usePressScale(scale: number = motion.pressScale) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() =>
    reduced
      ? { opacity: 1 - pressed.get() * 0.15 }
      : { transform: [{ scale: 1 - pressed.get() * (1 - scale) }] },
  );
  const onPressIn = useCallback(
    () => pressed.set(withTiming(1, { duration: 100, easing: EASE_OUT })),
    [pressed],
  );
  const onPressOut = useCallback(
    () => pressed.set(withTiming(0, { duration: motion.fast, easing: EASE_OUT })),
    [pressed],
  );
  return { style, onPressIn, onPressOut };
}

/**
 * Makes an Animated component accept NativeWind `className` next to animated styles.
 *
 * Mapping className straight onto `style` merges the class styles into the animated
 * style's handle; Reanimated then sees one handle and drops every class (rows lose
 * flex-row, background, border…). Resolving the classes into their own prop keeps
 * them as a separate entry in the style array.
 */
export function withClassName<P extends { style?: unknown }>(Component: ComponentType<P>) {
  type Props = P & { className?: string };
  const Styled = forwardRef<View, Props & { classStyle?: unknown }>(function StyledAnimated(
    { classStyle, style, ...props },
    ref,
  ) {
    return createElement(Component as ComponentType<object>, {
      ...props,
      ref,
      style: [classStyle, style],
    } as object);
  });
  cssInterop(Styled, { className: 'classStyle' } as never);
  return Styled as unknown as ComponentType<Props & RefAttributes<View>>;
}

/** Animated.View that also understands NativeWind `className`. */
export const AnimatedView = withClassName(Animated.createAnimatedComponent(View));
