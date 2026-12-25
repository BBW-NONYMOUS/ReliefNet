import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button as RNRButton } from '@/components/reusables/button';
import { Text as RNRText } from '@/components/reusables/text';
import { Avatar, Icon, Text, type IconName } from '@/components/ui';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';

interface HeaderAction {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Red unread dot (bell). */
  dot?: boolean;
}

export type AppHeaderProps =
  | {
      variant: 'greeting';
      title: string;
      subtitle?: string;
      name: string;
      avatarUrl?: string | null;
      unread?: number;
      onAvatarPress?: () => void;
      onBellPress: () => void;
      inverse?: boolean;
    }
  | {
      variant?: 'back';
      title?: string;
      subtitle?: string;
      /** Defaults to router.back(). Pass null for no back button (root tabs). */
      onBack?: (() => void) | null;
      actions?: HeaderAction[];
      right?: ReactNode;
      inverse?: boolean;
      /** No fill or border of its own: sits on a FrostedSurface over a map. */
      floating?: boolean;
    };

/** Greeting header (avatar · hello · bell) or a back header with title, built on React Native Reusables buttons. */
export function AppHeader(props: AppHeaderProps) {
  const titleClass = cn(
    'font-display text-[18px] leading-6',
    props.inverse ? 'text-inverse' : 'text-text',
  );

  if (props.variant === 'greeting') {
    return (
      <View className="flex-row items-center gap-3 px-4 pb-3 pt-2">
        <RNRButton
          variant="link"
          size="icon"
          accessibilityRole="button"
          accessibilityLabel={t('profile.title')}
          onPress={props.onAvatarPress}
          disabled={!props.onAvatarPress}
          className="h-12 w-12 rounded-full border-0 p-0 opacity-100 active:opacity-80"
        >
          <Avatar name={props.name} uri={props.avatarUrl} size={44} ring />
        </RNRButton>
        <View className="flex-1">
          <RNRText role="heading" className={titleClass} numberOfLines={2}>
            {props.title}
          </RNRText>
          {props.subtitle ? (
            <Text
              variant="footnote"
              tone={props.inverse ? 'inverse' : 'secondary'}
              numberOfLines={1}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        <HeaderIconButton
          icon="bell"
          label={
            props.unread
              ? `${t('common.notifications')}, ${props.unread} ${t('common.unread')}`
              : t('common.notifications')
          }
          onPress={props.onBellPress}
          dot={Boolean(props.unread)}
          inverse={props.inverse}
          testID="header-bell"
        />
      </View>
    );
  }

  const onBack =
    props.onBack === undefined
      ? () => (router.canGoBack() ? router.back() : router.replace('/'))
      : props.onBack;
  return (
    <View
      className={cn(
        'min-h-16 flex-row items-center gap-1 px-2 py-1',
        !props.inverse && !props.floating && 'mb-2 border-b border-border bg-card shadow-card',
      )}
    >
      {onBack ? (
        <HeaderIconButton
          icon="back"
          label={t('common.back')}
          onPress={onBack}
          inverse={props.inverse}
          testID="header-back"
        />
      ) : (
        <View className="w-2" />
      )}
      <View className={cn('flex-1', !onBack && 'pl-2')}>
        {props.title ? (
          <RNRText role="heading" className={titleClass} numberOfLines={1}>
            {props.title}
          </RNRText>
        ) : null}
        {props.subtitle ? (
          <Text variant="footnote" tone={props.inverse ? 'inverse' : 'secondary'} numberOfLines={1}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.actions?.map((a) => (
        <HeaderIconButton
          key={a.label}
          icon={a.icon}
          label={a.label}
          onPress={a.onPress}
          dot={a.dot}
          inverse={props.inverse}
        />
      ))}
      {props.right}
    </View>
  );
}

function HeaderIconButton({
  icon,
  label,
  onPress,
  dot,
  inverse,
  testID,
}: HeaderAction & { inverse?: boolean; testID?: string }) {
  return (
    <RNRButton
      testID={testID}
      variant="ghost"
      size="icon"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      className={cn(
        'h-12 w-12 rounded-card border-0',
        inverse ? 'active:bg-white/15' : 'active:bg-muted',
      )}
    >
      <Icon name={icon} size={24} color={inverse ? 'inverse' : 'text'} />
      {dot ? (
        <View
          className={cn(
            'absolute right-3 top-3 h-2.5 w-2.5 rounded-full border-2 bg-cta',
            inverse ? 'border-primary' : 'border-card',
          )}
        />
      ) : null}
    </RNRButton>
  );
}
