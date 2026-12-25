import { BlurView } from 'expo-blur';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { cn } from '@/lib/cn';
import { AnimatedView } from '@/lib/motion';

const SPRING = { damping: 22, stiffness: 220, reduceMotion: ReduceMotion.System };
const FLING_VELOCITY = 600;

/**
 * Frosted, see-through backdrop for UI floating over a map. Only the fill is
 * translucent; content on top stays fully opaque so it reads outdoors.
 * iOS / web blur what's behind. Android keeps a light translucent fill instead,
 * because its blur can't capture the map surface and would render black.
 */
export function FrostedSurface({ className, style }: { className?: string; style?: ViewStyle }) {
  return (
    <View
      pointerEvents="none"
      className={cn('absolute inset-0 overflow-hidden', className)}
      style={style}
    >
      {process.env.EXPO_OS === 'android' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 255, 255, 0.8)' }]} />
      ) : (
        <>
          <BlurView intensity={60} tint="systemThinMaterialLight" style={StyleSheet.absoluteFill} />
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 255, 255, 0.55)' }]}
          />
        </>
      )}
    </View>
  );
}

export interface FloatingPanelProps {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** Accessibility labels for the grabber in each state. */
  expandLabel: string;
  collapseLabel: string;
  /** Space to keep clear above the panel when fully open (a floating header). */
  topOffset: number;
  /** Gap between the panel and the bottom edge. */
  bottomOffset: number;
  /** Always visible and draggable: the summary shown while collapsed. */
  header: ReactNode;
  /** Always visible under the body (primary action). */
  footer?: ReactNode;
  /** Floats just above the panel (e.g. the card for a tapped map pin). */
  above?: ReactNode;
  /** Collapsed height (header + footer) once measured, for framing content behind it. */
  onCollapsedHeight?: (height: number) => void;
  /** Scrolls; only shown while expanded. */
  children: ReactNode;
  testID?: string;
}

/**
 * Bottom panel that floats over a full-screen map. Collapsed it shows only
 * `header` and `footer`; drag the grabber/header up (or tap the grabber) to
 * open the scrolling body. Must sit in a full-size container: it measures that
 * container to know how tall it may grow, so a keyboard-avoiding parent
 * shrinks it with the keyboard.
 */
export function FloatingPanel({
  expanded,
  onExpandedChange,
  expandLabel,
  collapseLabel,
  topOffset,
  bottomOffset,
  header,
  footer,
  above,
  onCollapsedHeight,
  children,
  testID,
}: FloatingPanelProps) {
  const containerH = useSharedValue(0);
  const headerH = useSharedValue(0);
  const footerH = useSharedValue(0);
  const aboveH = useSharedValue(0);
  // 0 = collapsed, 1 = open.
  const progress = useSharedValue(expanded ? 1 : 0);
  const dragStart = useSharedValue(0);

  useEffect(() => {
    progress.set(withSpring(expanded ? 1 : 0, SPRING));
  }, [expanded, progress]);

  // The floating card above went away: give its room back to the panel.
  const hasAbove = Boolean(above);
  useEffect(() => {
    if (!hasAbove) aboveH.set(0);
  }, [hasAbove, aboveH]);

  const range = () => {
    'worklet';
    const collapsed = headerH.get() + footerH.get();
    const open = Math.max(collapsed, containerH.get() - topOffset - bottomOffset - aboveH.get());
    return { collapsed, open };
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onStart(() => {
      dragStart.set(progress.get());
    })
    .onUpdate((e) => {
      const { collapsed, open } = range();
      const span = Math.max(1, open - collapsed);
      progress.set(Math.min(1, Math.max(0, dragStart.get() - e.translationY / span)));
    })
    .onEnd((e) => {
      const next =
        e.velocityY < -FLING_VELOCITY
          ? 1
          : e.velocityY > FLING_VELOCITY
            ? 0
            : progress.get() > 0.5
              ? 1
              : 0;
      progress.set(withSpring(next, SPRING));
      scheduleOnRN(onExpandedChange, next === 1);
    });

  const panelStyle = useAnimatedStyle(() => {
    const { collapsed, open } = range();
    if (collapsed === 0) return { opacity: 0 };
    return { opacity: 1, height: collapsed + (open - collapsed) * progress.get() };
  });
  const bodyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.4], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => containerH.set(e.nativeEvent.layout.height)}
    >
      <View
        pointerEvents="box-none"
        className="absolute left-3 right-3 gap-2"
        style={{ bottom: bottomOffset }}
      >
        {above ? (
          <View onLayout={(e) => aboveH.set(e.nativeEvent.layout.height + 8)}>{above}</View>
        ) : null}
        <AnimatedView
          testID={testID}
          className="overflow-hidden rounded-[24px] border border-white/70"
          style={[{ boxShadow: '0 8px 28px rgba(18, 24, 38, 0.22)' }, panelStyle]}
        >
          <FrostedSurface />
          <GestureDetector gesture={pan}>
            <View
              collapsable={false}
              onLayout={(e) => {
                headerH.set(e.nativeEvent.layout.height);
                onCollapsedHeight?.(e.nativeEvent.layout.height + footerH.get());
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={expanded ? collapseLabel : expandLabel}
                accessibilityState={{ expanded }}
                onPress={() => onExpandedChange(!expanded)}
                hitSlop={{ top: 8, bottom: 4 }}
                className="items-center pb-1.5 pt-2.5"
                testID={testID ? `${testID}-handle` : undefined}
              >
                <View className="h-1.5 w-11 rounded-full bg-border-strong/60" />
              </Pressable>
              {header}
            </View>
          </GestureDetector>
          <AnimatedView
            className="flex-1"
            style={bodyStyle}
            pointerEvents={expanded ? 'auto' : 'none'}
            importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
            accessibilityElementsHidden={!expanded}
          >
            <ScrollView
              className="flex-1"
              contentContainerClassName="gap-4 px-4 pb-4 pt-1"
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {children}
            </ScrollView>
          </AnimatedView>
          {footer ? (
            <View
              className="flex-row gap-2.5 border-t border-border/70 px-4 pb-4 pt-3"
              onLayout={(e) => {
                footerH.set(e.nativeEvent.layout.height);
                onCollapsedHeight?.(headerH.get() + e.nativeEvent.layout.height);
              }}
            >
              {footer}
            </View>
          ) : null}
        </AnimatedView>
      </View>
    </View>
  );
}
