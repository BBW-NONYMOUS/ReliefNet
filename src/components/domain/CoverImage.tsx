import { Image } from 'expo-image';
import { View } from 'react-native';

import { FloodIllustration, illustrationFromUri } from '@/components/illustrations';

export interface CoverImageProps {
  uri: string | null | undefined;
  blurhash?: string | null;
  accessibilityLabel?: string;
}

/**
 * Fills its parent with either a built-in illustration (`illustration:flood`)
 * or a remote/local photo via expo-image (blurhash placeholder, disk cache).
 */
export function CoverImage({ uri, blurhash, accessibilityLabel }: CoverImageProps) {
  const Illustration = illustrationFromUri(uri);
  // Registry entries are module-level components, so this is stable across renders.
  // eslint-disable-next-line react-hooks/static-components
  if (Illustration) return <Illustration accessibilityLabel={accessibilityLabel} />;
  if (!uri) return <FloodIllustration accessibilityLabel={accessibilityLabel} />;
  return (
    <View className="flex-1">
      <Image
        source={{ uri }}
        placeholder={blurhash ? { blurhash } : undefined}
        contentFit="cover"
        transition={200}
        cachePolicy="memory-disk"
        style={{ width: '100%', height: '100%' }}
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}
