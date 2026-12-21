import { Pressable, View } from 'react-native';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, Text, type IconName } from '@/components/ui';
import { categoryAssets } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';

import type { ReliefnetAssetName } from '@/assets/reliefnet';


export type CategoryTone = 'primary' | 'danger' | 'warning' | 'success';

export interface CategoryItem {
  key: string;
  label: string;
  icon: IconName;
  tone?: CategoryTone;
  onPress: () => void;
  selected?: boolean;
}

const bg: Record<CategoryTone, string> = {
  primary: 'bg-primary-light',
  danger: 'bg-danger-light',
  warning: 'bg-warning-light',
  success: 'bg-success-light',
};

export interface CategoryGridProps {
  items: CategoryItem[];
  /** Filters show a selected ring; shortcuts don't. */
  selectable?: boolean;
  className?: string;
  testID?: string;
}

/** 4–5 rounded icon tiles with labels (shortcuts or filters). */
export function CategoryGrid({ items, selectable, className, testID }: CategoryGridProps) {
  return (
    <View
      testID={testID}
      className={cn('flex-row justify-between gap-2', className)}
      accessibilityRole={selectable ? 'radiogroup' : undefined}
    >
      {items.map((c) => (
        <Pressable
          key={c.key}
          testID={testID ? `${testID}-${c.key}` : undefined}
          accessibilityRole={selectable ? 'radio' : 'button'}
          accessibilityState={selectable ? { selected: Boolean(c.selected) } : undefined}
          accessibilityLabel={c.label}
          onPress={c.onPress}
          className="flex-1 items-center gap-1.5"
        >
          {({ pressed }) => (
            <>
              <View
                className={cn(
                  'h-[54px] w-[54px] items-center justify-center rounded-[18px]',
                  bg[c.tone ?? 'primary'],
                  pressed && 'opacity-70',
                  selectable && c.selected && 'border-2 border-primary',
                )}
              >
                {c.icon in categoryAssets ? (
                  <AssetImage
                    name={
                      `icon_${categoryAssets[c.icon as keyof typeof categoryAssets]}` as ReliefnetAssetName
                    }
                    width={48}
                    height={48}
                  />
                ) : (
                  <Icon name={c.icon} size={24} color={c.tone ?? 'primary'} />
                )}
              </View>
              <Text
                variant="caption"
                weight={c.selected ? 'semibold' : 'medium'}
                className="text-center"
                numberOfLines={2}
              >
                {c.label}
              </Text>
            </>
          )}
        </Pressable>
      ))}
    </View>
  );
}
