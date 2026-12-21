import { AssetImage } from './AssetImage';

import type { ReliefnetAssetName } from '@/assets/reliefnet';

export const reliefArtwork = {
  shelter: 'icon_shelter',
  donor: 'mascot_volunteer',
  supplies: 'icon_supplies',
  delivery: 'illo_onboarding_track',
  community: 'illo_onboarding_welcome',
  gift: 'illo_thank_you',
  offline: 'illo_empty_requests',
  empty: 'illo_empty_requests',
  success: 'illo_donation_success',
} as const satisfies Record<string, ReliefnetAssetName>;

export type ReliefArtworkKind = keyof typeof reliefArtwork;

export function ReliefArtwork({
  kind,
  width = 180,
  label,
}: {
  kind: ReliefArtworkKind;
  width?: number;
  label?: string;
}) {
  return (
    <AssetImage name={reliefArtwork[kind]} width={width} label={label} testID={`artwork-${kind}`} />
  );
}
