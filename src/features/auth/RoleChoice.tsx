import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ReliefArtwork, type ReliefArtworkKind } from '@/components/illustrations/ReliefArtwork';
import { Icon, PressableScale, Sheet, Text } from '@/components/ui';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { AnimatedView, EASE_OUT, FADE_IN } from '@/lib/motion';
import { colors, motion } from '@/theme/tokens';

export interface RoleOption<V extends string> {
  value: V;
  title: string;
  hint: string;
  artwork: ReliefArtworkKind;
}

/** Long enough to see the choice land before the sheet slides away. */
const CLOSE_AFTER_PICK_MS = 220;
/** Let the screen finish arriving before the sheet rises over it. */
const AUTO_OPEN_DELAY_MS = 400;

/**
 * Role picker that keeps the form uncluttered: on the page it's a single
 * field-sized row ("I am registering as · Resident · Change"); the choice
 * itself — picture cards with a plain-language hint — lives in a bottom sheet.
 * Nothing is preselected, and with `autoOpen` the sheet asks first.
 */
export function RoleChoice<V extends string>({
  label,
  question,
  placeholder,
  footnote,
  options,
  value,
  onChange,
  error,
  autoOpen,
  testID,
}: {
  /** Field label on the page. */
  label: string;
  /** Sheet title. */
  question: string;
  /** Row text before a choice is made. */
  placeholder: string;
  /** Small print at the bottom of the sheet. */
  footnote?: string;
  options: RoleOption<V>[];
  value: V | undefined;
  onChange: (value: V) => void;
  error?: string;
  autoOpen?: boolean;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chosen = options.find((o) => o.value === value);

  useEffect(() => {
    if (!autoOpen || value) return;
    const id = setTimeout(() => setOpen(true), AUTO_OPEN_DELAY_MS);
    // A role picked in the meantime cancels the pending open.
    return () => clearTimeout(id);
  }, [autoOpen, value]);
  useEffect(() => () => void (closeTimer.current && clearTimeout(closeTimer.current)), []);

  const pick = (v: V) => {
    if (v !== value) Haptics.selectionAsync().catch(() => {});
    onChange(v);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_AFTER_PICK_MS);
  };

  return (
    <View className="gap-1.5">
      <Text variant="footnote" weight="medium" tone="secondary">
        {label}
      </Text>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.title ?? placeholder}`}
        accessibilityHint={error ?? (chosen ? t('common.change') : undefined)}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        className={cn(
          'min-h-[56px] flex-row items-center gap-3 rounded-input border bg-card px-3.5 py-2 active:bg-muted',
          error ? 'border-2 border-danger px-[13px]' : 'border-border',
        )}
      >
        {chosen ? (
          <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-primary-light">
            <ReliefArtwork kind={chosen.artwork} width={34} />
          </View>
        ) : (
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-muted">
            <Icon name="users" size={20} color="text-secondary" />
          </View>
        )}
        <Text
          variant="callout"
          weight={chosen ? 'semibold' : 'regular'}
          tone={chosen ? 'default' : 'secondary'}
          className="flex-1"
          numberOfLines={1}
        >
          {chosen?.title ?? placeholder}
        </Text>
        {chosen ? (
          <Text variant="footnote" weight="semibold" tone="primary">
            {t('common.change')}
          </Text>
        ) : (
          <Icon name="chevronDown" size={18} color="text-secondary" />
        )}
      </Pressable>
      {error ? (
        <AnimatedView
          entering={FADE_IN}
          className="flex-row items-start gap-1.5"
          accessibilityLiveRegion="polite"
        >
          <Icon name="info" size={14} color="danger" />
          <Text variant="label" tone="danger" className="flex-1">
            {error}
          </Text>
        </AnimatedView>
      ) : null}

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={question}
        testID={`${testID}-sheet`}
      >
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={question}
          className="gap-3 px-5 pb-2 pt-1"
        >
          {options.map((o) => (
            <RoleRow
              key={o.value}
              option={o}
              selected={o.value === value}
              onSelect={() => pick(o.value)}
              testID={testID ? `${testID}-${o.value}` : undefined}
            />
          ))}
          {footnote ? (
            <Text variant="label" tone="secondary" className="pt-1">
              {footnote}
            </Text>
          ) : null}
        </View>
      </Sheet>
    </View>
  );
}

function RoleRow<V extends string>({
  option,
  selected,
  onSelect,
  testID,
}: {
  option: RoleOption<V>;
  selected: boolean;
  onSelect: () => void;
  testID?: string;
}) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(selected ? 1 : 0);
  const lift = useSharedValue(1);
  const mounted = useRef(false);

  useEffect(() => {
    progress.set(withTiming(selected ? 1 : 0, { duration: motion.fast, easing: EASE_OUT }));
    // A small lift of the picture rewards the choice; never on first render.
    if (selected && mounted.current && !reduced) {
      lift.set(
        withSequence(
          withTiming(1.08, { duration: 120, easing: EASE_OUT }),
          withTiming(1, { duration: 200, easing: EASE_OUT }),
        ),
      );
    }
    mounted.current = true;
  }, [selected, reduced, progress, lift]);

  const rowStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(progress.get(), [0, 1], [colors.border, colors.primary]),
    backgroundColor: interpolateColor(
      progress.get(),
      [0, 1],
      [colors.card, colors['primary-light']],
    ),
  }));
  const artStyle = useAnimatedStyle(() => ({ transform: [{ scale: lift.get() }] }));
  const ringStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      progress.get(),
      [0, 1],
      [colors['text-secondary'], colors.primary],
    ),
  }));
  const dotStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: reduced ? 1 : 0.4 + progress.get() * 0.6 }],
  }));

  return (
    <PressableScale
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, selected }}
      accessibilityLabel={`${option.title}. ${option.hint}`}
      onPress={onSelect}
    >
      <AnimatedView
        style={rowStyle}
        className="min-h-[88px] flex-row items-center gap-3.5 rounded-xl border-2 border-border bg-card px-3.5 py-3"
      >
        <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-input bg-card">
          <AnimatedView style={artStyle}>
            <ReliefArtwork kind={option.artwork} width={52} />
          </AnimatedView>
        </View>
        <View className="flex-1 gap-0.5">
          <Text variant="headline" weight="semibold">
            {option.title}
          </Text>
          <Text variant="footnote" tone="secondary">
            {option.hint}
          </Text>
        </View>
        <AnimatedView
          style={ringStyle}
          className="h-6 w-6 items-center justify-center rounded-full border-2 border-text-secondary"
        >
          <AnimatedView style={dotStyle} className="h-3 w-3 rounded-full bg-primary" />
        </AnimatedView>
      </AnimatedView>
    </PressableScale>
  );
}
