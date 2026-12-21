import * as Haptics from 'expo-haptics';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';

import { Toast, ToastDescription, ToastTitle } from '@/components/gluestack/toast';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { EASE_OUT, popIn } from '@/lib/motion';
import { colors } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';

export type ToastKind = 'success' | 'error' | 'info' | 'alert' | 'loading';

export interface ToastInput {
  kind?: ToastKind;
  title: string;
  message?: string;
  /** ms; alerts and loading toasts stay until dismissed or replaced. */
  duration?: number;
  onPress?: () => void;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastState {
  current: ToastItem | null;
  /** Replaces whatever is showing; returns the new toast's id. */
  show: (t: ToastInput) => number;
  /** Hides the current toast, or only toast `id` if it is still the one showing. */
  hide: (id?: number) => void;
}

let seq = 0;
export const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  show: (input) => {
    const id = ++seq;
    set({ current: { ...input, id } });
    return id;
  },
  hide: (id) => {
    if (id === undefined || get().current?.id === id) set({ current: null });
  },
}));

/** Imperative API usable from anywhere (mutations, services). */
export const toast = {
  show: (input: ToastInput) => useToastStore.getState().show(input),
  success: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'success', title, message }),
  error: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'error', title, message }),
  info: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'info', title, message }),
  /**
   * Spinner toast that stays until replaced (e.g. by `toast.success`) or hidden
   * with `toast.hide(id)`.
   */
  loading: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'loading', title, message }),
  hide: (id?: number) => useToastStore.getState().hide(id),
};

export function useToast() {
  return toast;
}

const kindStyle: Record<
  ToastKind,
  {
    action: 'success' | 'error' | 'info' | 'warning';
    icon: IconName;
    accent: string;
    iconColor: string;
  }
> = {
  success: {
    action: 'success',
    icon: 'checkCircle',
    accent: 'border-l-success',
    iconColor: 'success',
  },
  error: { action: 'error', icon: 'xCircle', accent: 'border-l-danger', iconColor: 'danger' },
  info: { action: 'info', icon: 'info', accent: 'border-l-primary', iconColor: 'primary' },
  alert: { action: 'warning', icon: 'bellRing', accent: 'border-l-danger', iconColor: 'danger' },
  loading: { action: 'info', icon: 'info', accent: 'border-l-primary', iconColor: 'primary' },
};

// Module scope: layout-animation builders shouldn't be rebuilt every render.
// Exit ~20% quicker than entry, the way it came.
const TOAST_ENTER = FadeInDown.duration(300).easing(EASE_OUT);
const TOAST_EXIT = FadeOutDown.duration(240).easing(EASE_OUT);
const ICON_POP = popIn(120);

/** Where a flick would come to rest (Apple's exponential-decay projection). */
function project(velocity: number) {
  'worklet';
  return ((velocity / 1000) * 0.998) / (1 - 0.998);
}

/** Past the edge, the toast follows the finger less and less. */
function rubberband(overshoot: number, dimension: number) {
  'worklet';
  return (overshoot * dimension * 0.55) / (dimension + 0.55 * Math.abs(overshoot));
}

/**
 * Bottom toast host rendering the gluestack-ui Toast surface. Rises in; swipe
 * or flick down to dismiss, springs back otherwise. Mounted once in the root
 * layout.
 */
export function ToastHost() {
  const current = useToastStore((s) => s.current);
  const hide = useToastStore((s) => s.hide);
  const insets = useSafeAreaInsets();
  const dragY = useSharedValue(0);

  useEffect(() => {
    dragY.set(0);
    if (!current) return;
    // Outcome toasts get the matching haptic, in the same frame they appear.
    if (current.kind === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (current.kind === 'error') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
    if (current.kind === 'alert' || current.kind === 'loading') return;
    const id = setTimeout(hide, current.duration ?? (current.message ? 4500 : 3000));
    return () => clearTimeout(id);
  }, [current, hide, dragY]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-8, 8])
        .onUpdate((e) => {
          // Down is free; up resists.
          dragY.set(e.translationY >= 0 ? e.translationY : rubberband(e.translationY, 80));
        })
        .onEnd((e) => {
          if (dragY.get() + project(e.velocityY) > 60) {
            scheduleOnRN(hide);
          } else {
            dragY.set(withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: e.velocityY }));
          }
        }),
    [dragY, hide],
  );

  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.get() }],
    opacity: 1 - Math.min(Math.max(dragY.get(), 0) / 120, 0.6),
  }));

  if (!current) return null;
  const s = kindStyle[current.kind ?? 'info'];
  const isLoading = current.kind === 'loading';

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 px-4"
      style={{ paddingBottom: insets.bottom + 84 }}
    >
      <GestureDetector gesture={pan}>
        <Animated.View
          key={current.id}
          entering={TOAST_ENTER}
          exiting={TOAST_EXIT}
          style={dragStyle}
        >
          <Pressable
            accessibilityRole={isLoading ? 'progressbar' : 'alert'}
            accessibilityState={isLoading ? { busy: true } : undefined}
            accessibilityLiveRegion={isLoading ? 'polite' : 'assertive'}
            accessibilityLabel={[current.title, current.message].filter(Boolean).join('. ')}
            accessibilityHint={t('common.close')}
            onPress={() => {
              // Hide this toast by id first: onPress often shows a follow-up toast, and a
              // bare hide() afterwards would wipe that one instead.
              hide(current.id);
              current.onPress?.();
            }}
          >
            <Toast
              action={s.action}
              variant="solid"
              className={cn(
                'm-0 min-h-14 flex-row items-center gap-3 rounded-xl border-l-4 px-4 py-3 shadow-raised',
                s.accent,
              )}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Animated.View entering={ICON_POP}>
                  <Icon name={s.icon} size={22} color={s.iconColor} />
                </Animated.View>
              )}
              <View className="flex-1 gap-0.5">
                <ToastTitle className="font-semibold text-[14px] leading-5 text-text">
                  {current.title}
                </ToastTitle>
                {current.message ? (
                  <ToastDescription className="text-[13px] leading-[18px] text-text-secondary">
                    {current.message}
                  </ToastDescription>
                ) : null}
              </View>
              {current.onPress ? (
                <Icon name="chevronRight" size={18} color="text-secondary" />
              ) : null}
            </Toast>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
