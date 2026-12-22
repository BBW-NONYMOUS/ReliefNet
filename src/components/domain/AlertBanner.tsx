import { View } from 'react-native';

import { Badge } from '@/components/reusables/badge';
import { Text as RNRText } from '@/components/reusables/text';
import { Chip, Icon, PressableScale, Text } from '@/components/ui';
import { cn } from '@/lib/utils';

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
      className={cn('overflow-hidden rounded-card bg-danger shadow-raised', className)}
    >
      {image !== null ? (
        <View className="h-24">
          <CoverImage uri={image ?? 'illustration:flood'} />
        </View>
      ) : null}
      <View className="gap-2 px-4 pb-3.5 pt-3">
        <View className="flex-row items-center gap-2">
          <Badge variant="destructive" className="shrink rounded-pill bg-danger-ink px-2.5 py-1">
            <View className="shrink flex-row items-center gap-1">
              <Icon name="alert" size={16} color="inverse" />
              <RNRText
                className="shrink font-bold text-[13px] leading-[18px] text-inverse"
                numberOfLines={2}
              >
                {title}
              </RNRText>
            </View>
          </Badge>
          <View className="flex-1" />
          <Text variant="label" weight="medium" tone="inverse">
            {time}
          </Text>
        </View>
        <Text variant="body" weight="medium" tone="inverse">
          {message}
        </Text>
        {actions?.length ? (
          <View className="flex-row flex-wrap gap-2">
            {actions.map((a) => (
              <Chip
                key={a.label}
                label={a.label}
                onPress={a.onPress}
                onDark
                icon={a.selected ? 'check' : undefined}
              />
            ))}
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}
