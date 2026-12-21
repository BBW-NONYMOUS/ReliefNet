import { useState } from 'react';
import { FlatList, View, useWindowDimensions } from 'react-native';

import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { Photo } from '@/types/domain';

import { CoverImage } from './CoverImage';

/** Paged photo carousel with dots. Full-bleed minus screen padding. */
export function PhotoCarousel({ photos, height = 210 }: { photos: Photo[]; height?: number }) {
  const { width: screen } = useWindowDimensions();
  const width = screen - 32;
  const [index, setIndex] = useState(0);
  const list = photos.length ? photos : [{ url: 'illustration:flood' }];

  return (
    <View className="gap-2">
      <FlatList
        data={list}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p, i) => `${p.url}-${i}`}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ width, borderRadius: 16, overflow: 'hidden' }}
        renderItem={({ item, index: i }) => (
          <View style={{ width, height }} className="bg-muted">
            <CoverImage
              uri={item.url}
              blurhash={item.blurhash}
              accessibilityLabel={t('resident.photoOf', { n: i + 1, total: list.length })}
            />
          </View>
        )}
      />
      {list.length > 1 ? (
        <View
          className="flex-row justify-center gap-1.5"
          accessibilityLabel={t('resident.photoOf', { n: index + 1, total: list.length })}
        >
          {list.map((p, i) => (
            <View
              key={`${p.url}-${i}`}
              className={cn(
                'h-1.5 rounded-pill',
                i === index ? 'w-4 bg-primary' : 'w-1.5 bg-border',
              )}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
