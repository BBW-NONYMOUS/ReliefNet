import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { AssetImage } from './AssetImage';

/**
 * Vector illustrations from the RELIEFNET prototype. Used for campaign covers,
 * empty states and the welcome hero, so the app ships no stock photos and
 * renders crisply offline. Each scales to its container (slice = cover).
 */

interface IllustrationProps {
  width?: number | string;
  height?: number | string;
  /** "slice" crops like CSS object-fit: cover; "meet" letterboxes. */
  fit?: 'slice' | 'meet';
  accessibilityLabel?: string;
}

const ar = (fit: 'slice' | 'meet' = 'slice') => `xMidYMid ${fit}`;

export function FloodIllustration({ width = '100%', height = '100%', fit, accessibilityLabel = 'Flooded street' }: IllustrationProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 342 190" preserveAspectRatio={ar(fit)} accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5B7FB0" />
          <Stop offset="1" stopColor="#A9BFDD" />
        </LinearGradient>
        <LinearGradient id="wat" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3A7BC8" />
          <Stop offset="1" stopColor="#1D5FA6" />
        </LinearGradient>
      </Defs>
      <Rect width="342" height="190" fill="url(#sky)" />
      <Ellipse cx="60" cy="40" rx="48" ry="16" fill="#fff" opacity={0.35} />
      <Ellipse cx="250" cy="30" rx="60" ry="18" fill="#fff" opacity={0.3} />
      <Path d="M0 120 L80 95 L150 118 L230 92 L342 115 L342 190 L0 190Z" fill="#2F4E78" />
      <G stroke="#fff" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round">
        <Path d="M40 10v14M90 30v14M140 5v14M190 25v14M240 12v14M290 35v14M320 8v14M20 60v14M110 70v14M210 60v14M300 75v14" />
      </G>
      <Rect x="40" y="90" width="60" height="50" fill="#F3E7D3" />
      <Path d="M34 92 L70 62 L106 92Z" fill="#D1434C" />
      <Rect x="60" y="112" width="16" height="28" fill="#5F687A" />
      <Rect x="46" y="98" width="12" height="12" fill="#A9BFDD" />
      <Rect x="82" y="98" width="12" height="12" fill="#A9BFDD" />
      <Rect x="140" y="98" width="70" height="44" fill="#EAEEF4" />
      <Path d="M134 100 L175 70 L216 100Z" fill="#2B9A61" />
      <Rect x="164" y="116" width="16" height="26" fill="#5F687A" />
      <Rect x="148" y="106" width="12" height="12" fill="#A9BFDD" />
      <Rect x="190" y="106" width="12" height="12" fill="#A9BFDD" />
      <Rect x="250" y="88" width="56" height="54" fill="#F3E7D3" />
      <Path d="M244 90 L278 60 L312 90Z" fill="#D98A0B" />
      <Rect x="268" y="114" width="16" height="28" fill="#5F687A" />
      <Rect x="222" y="104" width="6" height="40" fill="#3B3F4A" />
      <Path d="M0 138 C40 128 70 148 110 138 S180 128 220 138 S300 148 342 138 L342 190 L0 190Z" fill="url(#wat)" />
      <Path d="M0 150 C40 142 70 158 110 150 S180 142 220 150 S300 158 342 150" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} fill="none" />
      <Path d="M0 166 C40 158 70 174 110 166 S180 158 220 166 S300 174 342 166" stroke="#fff" strokeOpacity={0.3} strokeWidth={2} fill="none" />
    </Svg>
  );
}

export function FireIllustration({ width = '100%', height = '100%', fit, accessibilityLabel = 'Residential fire' }: IllustrationProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 342 150" preserveAspectRatio={ar(fit)} accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Defs>
        <LinearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3B2F3E" />
          <Stop offset="1" stopColor="#8A4A3A" />
        </LinearGradient>
        <LinearGradient id="fl" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor="#D1434C" />
          <Stop offset="0.6" stopColor="#F2A33A" />
          <Stop offset="1" stopColor="#FFE08A" />
        </LinearGradient>
      </Defs>
      <Rect width="342" height="150" fill="url(#fsky)" />
      <Ellipse cx="120" cy="30" rx="70" ry="20" fill="#000" opacity={0.25} />
      <Ellipse cx="220" cy="22" rx="60" ry="16" fill="#000" opacity={0.2} />
      <Rect x="0" y="118" width="342" height="32" fill="#2B2230" />
      <Rect x="60" y="70" width="80" height="50" fill="#D9C7B0" />
      <Path d="M54 72 L100 40 L146 72Z" fill="#6B4C3B" />
      <Rect x="88" y="94" width="18" height="26" fill="#3B2F3E" />
      <Rect x="190" y="78" width="70" height="42" fill="#EAEEF4" />
      <Path d="M184 80 L225 52 L266 80Z" fill="#2B5A8A" />
      <Path d="M100 60 C90 40 118 36 112 20 C128 30 134 48 126 62 C140 56 142 42 138 34 C152 48 150 76 126 80 C108 84 94 74 100 60Z" fill="url(#fl)" />
      <Path d="M80 66 C74 52 92 50 90 38 C100 46 104 58 98 68 Z" fill="url(#fl)" opacity={0.9} />
      <Circle cx="300" cy="40" r="4" fill="#FFE08A" opacity={0.8} />
      <Circle cx="286" cy="58" r="3" fill="#F2A33A" opacity={0.8} />
    </Svg>
  );
}

export function ReliefIllustration({ width = '100%', height = '100%', fit, accessibilityLabel = 'Relief packs being sorted' }: IllustrationProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 342 120" preserveAspectRatio={ar(fit)} accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Defs>
        <LinearGradient id="rg" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E1F4E9" />
          <Stop offset="1" stopColor="#C9EBD8" />
        </LinearGradient>
      </Defs>
      <Rect width="342" height="120" fill="url(#rg)" />
      <Rect x="0" y="92" width="342" height="28" fill="#9ED3B4" />
      <G transform="translate(60 40)">
        <Rect width="64" height="52" rx="4" fill="#F2B35A" />
        <Rect x="26" width="12" height="52" fill="#C98A2E" />
        <Rect y="20" width="64" height="12" fill="#C98A2E" opacity={0.6} />
      </G>
      <G transform="translate(140 24)">
        <Rect width="78" height="68" rx="4" fill="#F7C978" />
        <Rect x="33" width="12" height="68" fill="#C98A2E" />
        <Path d="M39 26 C35 18 24 20 26 29 C28 35 34 39 39 44 C44 39 50 35 52 29 C54 20 43 18 39 26Z" fill="#D1434C" />
      </G>
      <G transform="translate(236 46)">
        <Rect width="56" height="46" rx="4" fill="#F2B35A" />
        <Rect x="22" width="12" height="46" fill="#C98A2E" />
      </G>
      <Circle cx="300" cy="26" r="12" fill="#2B9A61" />
      <Path d="M294 26 l4 4 8 -8" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function MapIllustration({ width = '100%', height = '100%', fit, accessibilityLabel = 'Map of affected area' }: IllustrationProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 310 110" preserveAspectRatio={ar(fit)} accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Rect width="310" height="110" fill="#EEF2E6" />
      <Path d="M0 70 C60 60 90 90 150 72 S240 50 310 64" stroke="#9FC6E8" strokeWidth={14} fill="none" strokeLinecap="round" />
      <Path d="M0 30 H310 M40 0 V110 M130 0 V110 M220 0 V110 M0 95 H310" stroke="#fff" strokeWidth={6} />
      <Path d="M0 30 H310 M40 0 V110 M130 0 V110 M220 0 V110 M0 95 H310" stroke="#D9DFC9" strokeWidth={2} />
      <Rect x="52" y="8" width="60" height="16" rx="2" fill="#DCE3CF" />
      <Rect x="142" y="40" width="64" height="40" rx="2" fill="#DCE3CF" />
      <Rect x="232" y="6" width="60" height="18" rx="2" fill="#DCE3CF" />
      <Circle cx="150" cy="70" r="22" fill="#D1434C" opacity={0.18} />
      <G transform="translate(150 52)">
        <Path d="M0 24 C-10 10 -12 4 -12 0 A12 12 0 1 1 12 0 C12 4 10 10 0 24Z" fill="#D1434C" />
        <Circle cy="0" r="5" fill="#fff" />
      </G>
      <G transform="translate(86 36)" opacity={0.85}>
        <Path d="M0 18 C-8 8 -9 3 -9 0 A9 9 0 1 1 9 0 C9 3 8 8 0 18Z" fill="#1D5FA6" />
        <Circle r="3.5" fill="#fff" />
      </G>
      <SvgText x="162" y="98" fontSize="9" fill="#5F687A">
        Creekside Rd.
      </SvgText>
    </Svg>
  );
}

export function HeroIllustration({ width = 280, height = 200, accessibilityLabel = 'Relief package reaching a flooded barangay' }: IllustrationProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 280 200" accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Defs>
        <LinearGradient id="hb" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#DCE8F8" />
        </LinearGradient>
        <LinearGradient id="hw" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5FA0E6" />
          <Stop offset="1" stopColor="#2D7FD3" />
        </LinearGradient>
      </Defs>
      <Circle cx="140" cy="100" r="92" fill="#fff" opacity={0.08} />
      <Circle cx="140" cy="100" r="70" fill="#fff" opacity={0.08} />
      <Circle cx="212" cy="46" r="18" fill="#FFD866" />
      <Rect x="46" y="112" width="50" height="40" fill="url(#hb)" />
      <Path d="M40 114 L71 86 L102 114Z" fill="#F2B35A" />
      <Rect x="64" y="130" width="14" height="22" fill="#154A82" />
      <Rect x="112" y="104" width="58" height="48" fill="url(#hb)" />
      <Path d="M106 106 L141 74 L176 106Z" fill="#D1434C" />
      <Rect x="134" y="124" width="14" height="28" fill="#154A82" />
      <Rect x="118" y="112" width="10" height="10" fill="#9FC6E8" />
      <Rect x="156" y="112" width="10" height="10" fill="#9FC6E8" />
      <Rect x="186" y="114" width="46" height="38" fill="url(#hb)" />
      <Path d="M180 116 L209 90 L238 116Z" fill="#2B9A61" />
      <Rect x="202" y="132" width="12" height="20" fill="#154A82" />
      <Path d="M20 150 C50 142 80 158 110 150 S170 142 200 150 S250 158 270 150 L270 200 L20 200Z" fill="url(#hw)" />
      <Path d="M20 164 C50 156 80 172 110 164 S170 156 200 164 S250 172 270 164" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} fill="none" />
      <G transform="translate(140 40)">
        <Path d="M-30 -8 L0 -22 L30 -8 L30 20 L0 34 L-30 20Z" fill="#F2B35A" />
        <Path d="M-30 -8 L0 6 L30 -8 M0 6 L0 34" stroke="#C98A2E" strokeWidth={2} fill="none" />
        <Path d="M0 -4 C-3 -10 -12 -8 -10 -1 C-9 3 -4 6 0 9 C4 6 9 3 10 -1 C12 -8 3 -10 0 -4Z" fill="#D1434C" transform="translate(0 14)" />
      </G>
      <Path d="M100 30 L108 24 M180 26 L172 20 M140 2 L140 10" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
    </Svg>
  );
}

export function ThumbIllustration({ variant = 1, width = '100%', height = '100%' }: IllustrationProps & { variant?: 1 | 2 }) {
  return variant === 1 ? (
    <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" accessibilityLabel="Flooded house" accessibilityRole="image">
      <Rect width="100" height="100" fill="#8FA9C9" />
      <Rect x="18" y="40" width="44" height="34" fill="#F3E7D3" />
      <Path d="M12 42 L40 20 L68 42Z" fill="#D1434C" />
      <Path d="M0 70 C20 64 40 76 60 70 S90 64 100 70 V100 H0Z" fill="#2D7FD3" />
    </Svg>
  ) : (
    <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" accessibilityLabel="Fallen utility pole" accessibilityRole="image">
      <Rect width="100" height="100" fill="#6F8EB2" />
      <Rect x="30" y="10" width="8" height="70" fill="#3B3F4A" />
      <Path d="M34 12 L80 50" stroke="#3B3F4A" strokeWidth={6} strokeLinecap="round" />
      <Path d="M0 76 C20 70 40 82 60 76 S90 70 100 76 V100 H0Z" fill="#2D7FD3" />
    </Svg>
  );
}

/** Shared ReliefNet heart mark from the asset pack. */
export function LogoMark({ size = 64 }: { size?: number }) {
  return <AssetImage name="logo_mark" width={size} height={size} label="RELIEFNET" />;
}

const registry = {
  flood: FloodIllustration,
  fire: FireIllustration,
  relief: ReliefIllustration,
  map: MapIllustration,
  hero: HeroIllustration,
  'thumb-1': (p: IllustrationProps) => <ThumbIllustration variant={1} {...p} />,
  'thumb-2': (p: IllustrationProps) => <ThumbIllustration variant={2} {...p} />,
} as const;

export type IllustrationName = keyof typeof registry;

/** Render `illustration:<name>` URIs that the API uses for built-in covers. */
export function illustrationFromUri(uri: string | null | undefined) {
  if (!uri?.startsWith('illustration:')) return null;
  const name = uri.slice('illustration:'.length) as IllustrationName;
  return registry[name] ?? null;
}
