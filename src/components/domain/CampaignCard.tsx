import { View } from 'react-native';

import { Text as RNRText } from '@/components/reusables/text';
import { PressableScale, ProgressBar, StatusBadge, Text } from '@/components/ui';
import { cn } from '@/lib/utils';

import { CoverImage } from './CoverImage';

export interface CampaignCardProps {
  title: string;
  subtitle: string;
  coverImage: string | null;
  coverBlurhash?: string | null;
  status: string;
  /** 0–1 */
  progress: number;
  progressLabel?: string;
  metaLeft: string;
  metaRight: string;
  /** horizontal = fixed 250px for carousels; vertical = full width. */
  layout?: 'horizontal' | 'vertical';
  onPress?: () => void;
  className?: string;
  testID?: string;
}

/** React Native Reusables card surface: cover image with status badge overlay, title, subtitle, progress and a meta line. */
export function CampaignCard({
  title,
  subtitle,
  coverImage,
  coverBlurhash,
  status,
  progress,
  progressLabel,
  metaLeft,
  metaRight,
  layout = 'vertical',
  onPress,
  className,
  testID,
}: CampaignCardProps) {
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}. ${metaLeft} ${metaRight}`}
      onPress={onPress}
      disabled={!onPress}
      className={cn(
        'overflow-hidden rounded-card border border-border bg-card shadow-card',
        className,
      )}
      style={layout === 'horizontal' ? { width: 250 } : { alignSelf: 'stretch' }}
    >
      {/* 3:2-ish cover, matching the prototype's 140px on a 250px card */}
      <View className="h-[140px] bg-muted">
        <CoverImage uri={coverImage} blurhash={coverBlurhash} />
        <View className="absolute left-2.5 top-2.5">
          <StatusBadge status={status} />
        </View>
      </View>
      <View className="gap-2 px-4 pb-4 pt-3">
        <RNRText
          role="heading"
          className="font-semibold text-[15px] leading-[21px] text-text"
          numberOfLines={2}
        >
          {title}
        </RNRText>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {subtitle}
        </Text>
        <ProgressBar
          value={progress}
          accessibilityLabel={progressLabel ?? `${Math.round(progress * 100)}%`}
        />
        <View className="flex-row items-baseline justify-between gap-2">
          <Text variant="footnote" weight="semibold" tone="primary" numberOfLines={1}>
            {metaLeft}
          </Text>
          <Text variant="label" tone="secondary" numberOfLines={1} className="flex-shrink">
            {metaRight}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}
