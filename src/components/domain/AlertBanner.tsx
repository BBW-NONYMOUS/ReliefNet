import { View } from 'react-native';

import { Badge, BadgeText } from '@/components/gluestack/badge';
import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import { Chip, Icon, PressableScale, Text } from '@/components/ui';
import { cn } from '@/lib/cn';

import { CoverImage } from './CoverImage';

export interface AlertBannerProps {
  title: string;
  time: string;
  message: string;
  image?: string | null;
  actions?: { label: string; onPress: () => void; selected?: boolean }[];
  onPress?: () => void;
  className?: string;
  testID?: string;
}

/** Red disaster alert card: image strip, "ACTIVE ALERT · …" badge row with time, message, action chips. */
export function AlertBanner({
  title,
  time,
  message,
  image,
  actions,
  onPress,
  className,
  testID,
}: AlertBannerProps) {
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${message}. ${time}`}
      onPress={onPress}
      disabled={!onPress}
      className={cn('overflow-hidden rounded-xl bg-danger shadow-raised', className)}
    >
      {image !== null ? (
        <View className="h-24">
          <CoverImage uri={image ?? 'illustration:flood'} />
        </View>
      ) : null}
      <VStack space="sm" className="px-4 pb-3.5 pt-3">
        <HStack space="sm" className="items-center">
          <Badge variant="outline" className="rounded-md border-0 bg-white/20 px-2 py-0.5">
            <HStack space="xs" className="items-center">
              <Icon name="alert" size={14} color="inverse" />
              <BadgeText className="font-bold text-[11px] leading-4 text-inverse" numberOfLines={1}>
                {title}
              </BadgeText>
            </HStack>
          </Badge>
          <View className="flex-1" />
          <Text variant="caption" tone="inverse">
            {time}
          </Text>
        </HStack>
        <Text variant="body" weight="medium" tone="inverse">
          {message}
        </Text>
        {actions?.length ? (
          <HStack space="sm" className="flex-wrap">
            {actions.map((a) => (
              <Chip
                key={a.label}
                label={a.label}
                onPress={a.onPress}
                onDark
                icon={a.selected ? 'check' : undefined}
              />
            ))}
          </HStack>
        ) : null}
      </VStack>
    </PressableScale>
  );
}
