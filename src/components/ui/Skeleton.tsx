import { View, type DimensionValue } from 'react-native';

import { Skeleton as GSSkeleton } from '@/components/gluestack/skeleton';
import { cn } from '@/lib/cn';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  className?: string;
}

/** gluestack-ui pulsing placeholder block. */
export function Skeleton({ width = '100%', height = 14, radius = 8, className }: SkeletonProps) {
  return (
    <GSSkeleton
      variant="rounded"
      startColor="bg-muted"
      importantForAccessibility="no-hide-descendants"
      className={cn('h-auto w-auto', className)}
      style={{ width, height, borderRadius: radius }}
    />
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
