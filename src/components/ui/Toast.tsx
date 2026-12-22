import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { Toaster, toastEmitter, type TToastId } from '@/components/reacticx/molecules/Toast';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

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

/** RELIEFNET kinds → Reacticx toast types. */
const rcxType = {
  success: 'success',
  error: 'error',
  info: 'info',
  alert: 'warning',
  loading: 'loading',
} as const;

const rcxId = (id: number): TToastId => `reliefnet-${id}`;

/** Light Reacticx toast theme in the RELIEFNET palette. */
const TOAST_COLORS = {
  card: colors.card,
  border: colors.border,
  foreground: colors.text,
  mutedForeground: colors['text-secondary'],
  primaryForeground: colors.inverse,
  subtle: colors.muted,
  destructive: colors.danger,
  success: colors.success,
  info: colors.primary,
  warning: colors.danger,
  shadow: colors.text,
};

/**
 * Bottom toast host built on the Reacticx Toaster (spring entrance, swipe to
 * dismiss, animated status icons). The zustand store above stays the single
 * source of truth — one toast at a time, the newest replacing the last — and
 * this host mirrors it into Reacticx. Mounted once in the root layout.
 */
export function ToastHost() {
  const current = useToastStore((s) => s.current);
  const hide = useToastStore((s) => s.hide);
  const insets = useSafeAreaInsets();
  const shown = useRef<number | null>(null);

  useEffect(() => {
    if (shown.current !== null && shown.current !== current?.id) {
      toastEmitter.dismiss(rcxId(shown.current));
      shown.current = null;
    }
    if (!current || shown.current === current.id) return;
    shown.current = current.id;

    // Outcome toasts get the matching haptic, in the same frame they appear.
    if (current.kind === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (current.kind === 'error') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }

    const kind = current.kind ?? 'info';
    const sticky = kind === 'alert' || kind === 'loading';
    const id = current.id;
    toastEmitter.create({
      id: rcxId(id),
      type: rcxType[kind],
      message: current.title,
      description: current.message,
      duration: sticky ? Infinity : (current.duration ?? (current.message ? 4500 : 3000)),
      icon: kind === 'alert' ? <Icon name="bellRing" size={20} color="danger" /> : undefined,
      accessibilityHint: t('common.close'),
      // Swiped away or timed out: clear the store, but only if this is still the one showing.
      onDismiss: () => hide(id),
      onAutoClose: () => hide(id),
      onPress: current.onPress
        ? () => {
            // Hide this toast by id first: onPress often shows a follow-up toast, and a
            // bare hide() afterwards would wipe that one instead.
            hide(id);
            current.onPress?.();
          }
        : undefined,
    });
  }, [current, hide]);

  const regionStyle = useMemo(() => ({ bottom: insets.bottom + 84 }), [insets.bottom]);

  return (
    <Toaster
      position="bottom"
      theme="light"
      colors={TOAST_COLORS}
      visibleToasts={1}
      swipeDirection="vertical"
      style={regionStyle}
      titleStyle={{ fontFamily: 'Inter_600SemiBold', fontWeight: 'normal' }}
      descriptionStyle={{ fontFamily: 'Inter_400Regular', fontWeight: 'normal' }}
    />
  );
}
