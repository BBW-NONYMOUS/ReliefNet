import { Image } from 'expo-image';

import { reliefnetAssets, type ReliefnetAssetName } from '@/assets/reliefnet';

/** Preserves the artwork proportions; decorative unless a label is provided. */
export function AssetImage({
  name,
  width = 48,
  height,
  label,
  tintColor,
  testID,
}: {
  name: ReliefnetAssetName;
  width?: number;
  height?: number;
  label?: string;
  tintColor?: string;
  testID?: string;
}) {
  const asset = reliefnetAssets[name];
  return (
    <Image
      source={asset.source}
      contentFit="contain"
      accessible={Boolean(label)}
      accessibilityLabel={label}
      tintColor={tintColor}
      testID={testID}
      style={{ width, maxWidth: '100%', height: height ?? (width * asset.height) / asset.width }}
    />
  );
}
