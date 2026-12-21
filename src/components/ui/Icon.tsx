import {
  ArrowLeft,
  Bell,
  BellRing,
  Building2,
  CalendarClock,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  Construction,
  Droplets,
  EllipsisVertical,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Globe,
  HandHeart,
  Heart,
  Hourglass,
  House,
  Images,
  Info,
  Landmark,
  LayoutGrid,
  ListChecks,
  LocateFixed,
  Lock,
  LogOut,
  type LucideIcon,
  Map as MapIcon,
  MapPin,
  Minus,
  Mountain,
  Navigation,
  Package,
  PenLine,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Siren,
  Smartphone,
  Stethoscope,
  Tent,
  Trash2,
  TriangleAlert,
  Truck,
  User,
  Users,
  Wallet,
  Waves,
  WifiOff,
  Wind,
  X,
} from 'lucide-react-native';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { colors, type ColorToken } from '@/theme/tokens';

import type { ReliefnetAssetName } from '@/assets/reliefnet';

/** Names used in the prototype, plus the extras the screens need. */
const icons = {
  home: House,
  alert: TriangleAlert,
  list: ListChecks,
  user: User,
  users: Users,
  heart: Heart,
  handHeart: HandHeart,
  truck: Truck,
  bell: Bell,
  bellRing: BellRing,
  pin: MapPin,
  map: MapIcon,
  search: Search,
  check: Check,
  checkCircle: CircleCheck,
  xCircle: CircleX,
  clock: Clock,
  calendar: CalendarClock,
  camera: Camera,
  images: Images,
  phone: Phone,
  menu: EllipsisVertical,
  doc: FileText,
  info: Info,
  back: ArrowLeft,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  chevronDown: ChevronDown,
  close: X,
  plus: Plus,
  minus: Minus,
  eye: Eye,
  eyeOff: EyeOff,
  lock: Lock,
  locate: LocateFixed,
  navigation: Navigation,
  flood: Waves,
  fire: Flame,
  typhoon: Wind,
  landslide: Mountain,
  earthquake: Building2,
  roadBlock: Construction,
  medical: Stethoscope,
  food: Package,
  water: Droplets,
  shelter: Tent,
  rescue: Siren,
  grid: LayoutGrid,
  wallet: Wallet,
  bank: Landmark,
  phoneApp: Smartphone,
  qr: QrCode,
  shield: ShieldCheck,
  globe: Globe,
  logOut: LogOut,
  settings: Settings,
  offline: WifiOff,
  refresh: RefreshCw,
  trash: Trash2,
  hourglass: Hourglass,
  pen: PenLine,
  circleDashed: CircleDashed,
  supplies: Package,
  clothing: Package,
  blankets: Package,
  funds: Wallet,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export const categoryAssets = {
  medical: 'first_aid',
  food: 'food',
  water: 'water',
  shelter: 'shelter',
  supplies: 'supplies',
  clothing: 'clothing',
  blankets: 'blankets',
  funds: 'funds',
} as const;

export interface IconProps {
  name: IconName;
  size?: number;
  /** A colour token name or a raw colour (for white-on-image overlays). */
  color?: ColorToken | (string & {});
  strokeWidth?: number;
  /** Icons are decorative by default; pass a label to expose one to screen readers. */
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon({
  name,
  size = 22,
  color = 'text',
  strokeWidth = 2,
  accessibilityLabel,
  testID,
}: IconProps) {
  const Cmp = icons[name];
  const resolved = (colors as Record<string, string>)[color] ?? color;
  const category = categoryAssets[name as keyof typeof categoryAssets];
  if (category) {
    return (
      <AssetImage
        name={`glyph_${category}` as ReliefnetAssetName}
        width={size}
        height={size}
        label={accessibilityLabel}
        testID={testID}
        tintColor={resolved === colors.inverse ? resolved : undefined}
      />
    );
  }
  return (
    <Cmp
      size={size}
      color={resolved}
      strokeWidth={strokeWidth}
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
    />
  );
}
