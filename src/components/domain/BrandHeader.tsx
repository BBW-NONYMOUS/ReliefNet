import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text, type IconName } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface BrandHeaderAction {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Amber dot (unread). */
  dot?: boolean;
  testID?: string;
}

export interface BrandHeaderProps {
  /** Small line above the title ("Good afternoon,"). */
  eyebrow?: string;
  title: string;
  /** Line under the title row, e.g. the user's barangay. */
  subtitle?: string;
  /** Icon shown before the subtitle. */
  subtitleIcon?: IconName;
  /** Leading tile: an avatar or logo. Defaults to the ReliefNet mark. */
  leading?: ReactNode;
  action?: BrandHeaderAction;
  /** Extra space under the band for a card to overlap it (Screen `hero`). */
  overlap?: number;
  /** Larger title (profile). */
  size?: 'md' | 'lg';
  testID?: string;
}

/** The ReliefNet mark: heart with a cross, white tile. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <View
      className="items-center justify-center rounded-card bg-card"
      style={{ width: size, height: size }}
    >
      <Icon name="heart" size={Math.round(size * 0.55)} color="primary" strokeWidth={2.2} />
    </View>
  );
}

/**
 * Brand-blue band that runs under the status bar: leading tile, eyebrow + title,
 * an optional square action (bell) and a subtitle line. Pair it with
 * `<Screen hero={…}>` so the first card overlaps its lower edge.
 */
export function BrandHeader({
  eyebrow,
  title,
  subtitle,
  subtitleIcon = 'pin',
  leading,
  action,
  overlap = 56,
  size = 'md',
  testID,
}: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <View
      testID={testID}
      className="gap-4 bg-primary px-5"
      style={{ paddingTop: insets.top + 16, paddingBottom: overlap + 16 }}
    >
      {focused ? <StatusBar style="light" /> : null}
      <View className="flex-row items-center gap-3">
        {leading ?? <BrandMark />}
        <View className="flex-1">
          {eyebrow ? (
            <Text variant="footnote" tone="inverseSecondary" numberOfLines={1}>
              {eyebrow}
            </Text>
          ) : null}
          <Text
            variant={size === 'lg' ? 'title2' : 'title3'}
            display
            tone="inverse"
            numberOfLines={2}
            accessibilityRole="header"
          >
            {title}
          </Text>
          {size === 'lg' && subtitle ? (
            <Text variant="footnote" tone="inverseSecondary" numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {action ? (
          <Pressable
            testID={action.testID}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.onPress}
            className={cn(
              'h-12 w-12 items-center justify-center rounded-card border border-white/35 bg-white/10',
              'active:bg-white/20',
            )}
          >
            <Icon name={action.icon} size={22} color="inverse" />
            {action.dot ? (
              <View className="absolute right-[11px] top-[10px] h-[11px] w-[11px] rounded-full border-2 border-primary bg-cta" />
            ) : null}
          </Pressable>
        ) : null}
      </View>
      {size === 'md' && subtitle ? (
        <View className="flex-row items-center gap-1.5">
          <Icon name={subtitleIcon} size={16} color="inverse-secondary" />
          <Text variant="footnote" tone="inverseSecondary" numberOfLines={1} className="flex-1">
            {subtitle}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
