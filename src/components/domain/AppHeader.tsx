import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button as GSButton } from '@/components/gluestack/button';
import { Heading } from '@/components/gluestack/heading';
import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import { Avatar, Icon, Text, type IconName } from '@/components/ui';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';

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
    };

/** Greeting header (avatar · hello · bell) or a back header with title, built on gluestack stacks. */
export function AppHeader(props: AppHeaderProps) {
  const titleClass = cn(
    'font-display text-[18px] leading-6',
    props.inverse ? 'text-inverse' : 'text-text',
  );

  if (props.variant === 'greeting') {
    return (
      <HStack space="md" className="items-center px-4 pb-3 pt-2">
        <GSButton
          variant="link"
          size="icon"
          accessibilityRole="button"
          accessibilityLabel={t('profile.title')}
          onPress={props.onAvatarPress}
          isDisabled={!props.onAvatarPress}
          className="h-11 w-11 rounded-full p-0 data-[disabled=true]:opacity-100"
        >
          <Avatar name={props.name} uri={props.avatarUrl} size={44} ring />
        </GSButton>
        <VStack className="flex-1">
          <Heading size="md" className={titleClass} numberOfLines={2}>
            {props.title}
          </Heading>
          {props.subtitle ? (
            <Text
              variant="footnote"
              tone={props.inverse ? 'inverse' : 'secondary'}
              numberOfLines={1}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </VStack>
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
      </HStack>
    );
  }

  const onBack =
    props.onBack === undefined
      ? () => (router.canGoBack() ? router.back() : router.replace('/'))
      : props.onBack;
  return (
    <HStack
      space="xs"
      className={cn(
        'min-h-16 items-center px-2 py-1',
        !props.inverse && 'mb-2 border-b border-border bg-card',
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
      <VStack className={cn('flex-1', !onBack && 'pl-2')}>
        {props.title ? (
          <Heading size="md" className={titleClass} numberOfLines={1}>
            {props.title}
          </Heading>
        ) : null}
        {props.subtitle ? (
          <Text variant="footnote" tone={props.inverse ? 'inverse' : 'secondary'} numberOfLines={1}>
            {props.subtitle}
          </Text>
        ) : null}
      </VStack>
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
    </HStack>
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
    <GSButton
      testID={testID}
      variant="ghost"
      size="icon"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      className={cn(
        'h-12 w-12 rounded-card',
        inverse ? 'data-[active=true]:bg-white/15' : 'data-[active=true]:bg-muted',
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
    </GSButton>
  );
}
