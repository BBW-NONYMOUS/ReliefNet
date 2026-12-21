import { type ReactNode, type RefObject } from 'react';
import {
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

export interface ScreenProps {
  header?: ReactNode;
  /**
   * Edge-to-edge band that scrolls with the content and runs under the status
   * bar (BrandHeader). The first child overlaps its lower edge by `heroOverlap`.
   */
  hero?: ReactNode;
  heroOverlap?: number;
  /** Sticky action bar pinned above the home indicator. */
  footer?: ReactNode;
  children: ReactNode;
  /** false = render children in a plain View (lists that scroll themselves). */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Full-bleed primary background (welcome screen). */
  tone?: 'default' | 'primary';
  contentClassName?: string;
  /** Extra bottom padding when a floating tab bar overlaps content. */
  tabBarInset?: boolean;
  scrollRef?: RefObject<ScrollView | null>;
  scrollProps?: ScrollViewProps;
  testID?: string;
}

/** Safe-area-aware page: header, scrolling content with pull-to-refresh, sticky footer. */
export function Screen({
  header,
  hero,
  heroOverlap = 56,
  footer,
  children,
  scroll = true,
  refreshing,
  onRefresh,
  tone = 'default',
  contentClassName,
  tabBarInset,
  scrollRef,
  scrollProps,
  testID,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = footer ? 16 : tabBarInset ? 24 : insets.bottom + 24;

  return (
    <KeyboardAvoidingView
      testID={testID}
      behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
      className={cn('flex-1', tone === 'primary' ? 'bg-primary' : 'bg-bg')}
      style={{ paddingTop: hero ? 0 : insets.top }}
    >
      {header}
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName={hero ? undefined : cn('gap-4 px-4 pt-1', contentClassName)}
          contentContainerStyle={{ paddingBottom: bottomPad }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                tintColor={hero ? colors.inverse : colors.primary}
                colors={[colors.primary]}
                progressViewOffset={hero ? insets.top : undefined}
              />
            ) : undefined
          }
          {...scrollProps}
        >
          {hero ? (
            <>
              {hero}
              <View
                className={cn('gap-4 px-4', contentClassName)}
                style={{ marginTop: -heroOverlap }}
              >
                {children}
              </View>
            </>
          ) : (
            children
          )}
        </ScrollView>
      ) : (
        <View className={cn('flex-1', contentClassName)}>{children}</View>
      )}
      {footer ? (
        <View
          className="flex-row gap-2.5 border-t border-border bg-card px-4 pt-3 shadow-hard-4"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
