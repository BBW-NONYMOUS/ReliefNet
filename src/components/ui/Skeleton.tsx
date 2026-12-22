import { View, type DimensionValue } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Shimmer } from '@/components/reacticx/molecules/Shimmer/Shimmer';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  className?: string;
}

/**
 * Reacticx Shimmer placeholder block: a soft white sweep across the muted
 * fill. Static when the OS asks for reduced motion. Hidden from screen readers.
 */
export function Skeleton({ width = '100%', height = 14, radius = 8, className }: SkeletonProps) {
  const reduced = useReducedMotion();
  const shape = { width, height, borderRadius: radius };
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={cn('overflow-hidden', className)}
      style={shape}
    >
      {reduced ? (
        <View style={[shape, { backgroundColor: colors.muted }]} />
      ) : (
        <Shimmer
          preset="reliefnet"
          duration={1400}
          style={{ width: '100%', height: '100%', borderRadius: radius }}
        />
      )}
    </View>
  );
}

/** Skeleton shaped like a ListItem row. */
export function SkeletonRow() {
  return (
    <View className="min-h-16 flex-row items-center gap-3 rounded-card border border-border bg-card px-3.5 py-3">
      <Skeleton width={44} height={44} radius={12} />
      <View className="flex-1 gap-2">
        <Skeleton width="70%" height={14} />
        <Skeleton width="45%" height={12} />
      </View>
      <Skeleton width={84} height={28} radius={999} />
    </View>
  );
}

/** Skeleton shaped like a CampaignCard. */
export function SkeletonCard({ width = 250 }: { width?: DimensionValue }) {
  return (
    <View style={{ width }} className="overflow-hidden rounded-card border border-border bg-card">
      <Skeleton height={140} radius={0} />
      <View className="gap-2.5 p-3.5">
        <Skeleton width="80%" height={14} />
        <Skeleton width="55%" height={10} />
        <Skeleton height={8} radius={4} />
      </View>
    </View>
  );
}
