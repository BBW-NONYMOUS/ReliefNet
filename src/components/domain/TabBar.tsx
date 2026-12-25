import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, View } from 'react-native';

import { Badge } from '@/components/reusables/badge';
import { Icon, Text, type IconName } from '@/components/ui';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

export interface TabSpec {
  /** Route name inside the tabs layout. */
  name: string;
  label: string;
  icon: IconName;
  badge?: number;
}

export interface TabBarProps extends BottomTabBarProps {
  tabs: TabSpec[];
  /** Raised 56px centre button, placed after the first `centerAfter` tabs. */
  centerAction: {
    label: string;
    /** Visible word under the button (defaults to `label`). */
    shortLabel?: string;
    icon: IconName;
    onPress: () => void;
  };
  centerAfter?: number;
}

/**
 * RELIEFNET tab bar: white bar with a hairline top border, a blue pill behind
 * the active icon, and a raised amber action in the centre (Report for
 * residents, Donate for donors) that always shows its word. Safe-area aware.
 */
export function TabBar({
  state,
  navigation,
  insets,
  tabs,
  centerAction,
  centerAfter = 2,
}: TabBarProps) {
  const activeName = state.routes[state.index]?.name;

  const renderTab = (tab: TabSpec) => {
    const route = state.routes.find((r) => r.name === tab.name);
    if (!route) return null;
    const focused = activeName === tab.name;
    return (
      <Pressable
        key={tab.name}
        testID={`tab-${tab.name}`}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={tab.badge ? `${tab.label}, ${tab.badge}` : tab.label}
        onPress={() => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            Haptics.selectionAsync().catch(() => {});
            navigation.navigate(route.name, route.params);
          }
        }}
        onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
        className="min-h-12 flex-1 items-center justify-center gap-1 rounded-card py-1 active:opacity-70"
      >
        {/* Not collapsable: Android flattens it while it has no fill, then drops the radius when tinted. */}
        <View
          collapsable={false}
          className={cn(
            'h-[30px] w-full max-w-14 items-center justify-center rounded-pill',
            focused && 'bg-primary-light',
          )}
        >
          <Icon
            name={tab.icon}
            size={22}
            color={focused ? colors.primary : colors['text-secondary']}
            strokeWidth={focused ? 2.2 : 2}
          />
          {tab.badge ? (
            <Badge
              variant="destructive"
              className="absolute -top-1 right-1.5 min-w-[18px] border-2 border-card bg-danger px-1 py-0"
            >
              <Text
                variant="caption"
                weight="bold"
                tone="inverse"
                className="text-center text-[11px] leading-[14px]"
                maxFontSizeMultiplier={1.2}
              >
                {tab.badge > 9 ? '9+' : tab.badge}
              </Text>
            </Badge>
          ) : null}
        </View>
        <Text
          variant="label"
          weight={focused ? 'bold' : 'medium'}
          className={focused ? 'text-primary' : 'text-text-secondary'}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row items-start border-t border-border bg-card px-2 pt-2 shadow-raised"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {tabs.slice(0, centerAfter).map(renderTab)}
      <Pressable
        testID="tab-center-action"
        accessibilityRole="button"
        accessibilityLabel={centerAction.label}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          centerAction.onPress();
        }}
        className="flex-1 items-center gap-1"
      >
        {({ pressed }) => (
          <>
            <View
              className={cn(
                '-mt-6 h-14 w-14 items-center justify-center rounded-full border-4 border-card shadow-fab',
                pressed ? 'bg-cta-pressed' : 'bg-cta',
              )}
            >
              <Icon name={centerAction.icon} size={26} color="cta-ink" strokeWidth={2.4} />
            </View>
            <Text
              variant="label"
              weight="bold"
              className="text-cta-ink"
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {centerAction.shortLabel ?? centerAction.label}
            </Text>
          </>
        )}
      </Pressable>
      {tabs.slice(centerAfter).map(renderTab)}
    </View>
  );
}
