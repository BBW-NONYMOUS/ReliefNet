import { Badge } from '@/components/reusables/badge';
import { tDynamic } from '@/i18n';
import { cn } from '@/lib/utils';
import type { ColorToken } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export const BADGE_STATUSES = [
  'Pending',
  'Verified',
  'Ongoing',
  'Completed',
  'Rejected',
  'Urgent',
  'Waiting',
  'Priority',
] as const;
export type BadgeStatus = (typeof BADGE_STATUSES)[number];

/**
 * The canonical status families (one status, one word, one colour). Text uses
 * the darker "ink" shade of each family on its tint (all ≥ 6:1); the bright hue
 * is for fills, dots and icons only. Every badge carries an icon and a word,
 * so colour is never the only signal.
 */
const styles: Record<BadgeStatus, { box: string; text: string; ink: ColorToken; icon: IconName }> =
  {
    Pending: {
      box: 'bg-neutral-light',
      text: 'text-neutral-ink',
      ink: 'neutral-ink',
      icon: 'circleDashed',
    },
    Verified: {
      box: 'bg-primary-light',
      text: 'text-primary-dark',
      ink: 'primary-dark',
      icon: 'shield',
    },
    Ongoing: {
      box: 'bg-warning-light',
      text: 'text-warning-ink',
      ink: 'warning-ink',
      icon: 'clock',
    },
    Waiting: {
      box: 'bg-warning-light',
      text: 'text-warning-ink',
      ink: 'warning-ink',
      icon: 'clock',
    },
    Priority: {
      box: 'bg-priority-light',
      text: 'text-priority-ink',
      ink: 'priority-ink',
      icon: 'alert',
    },
    Completed: {
      box: 'bg-success-light',
      text: 'text-success-ink',
      ink: 'success-ink',
      icon: 'checkCircle',
    },
    Rejected: {
      box: 'bg-danger-light',
      text: 'text-danger-ink',
      ink: 'danger-ink',
      icon: 'xCircle',
    },
    Urgent: { box: 'bg-danger', text: 'text-inverse', ink: 'inverse', icon: 'alert' },
  };

/** Backend status strings (requests, donations, incidents, campaigns) → badge family. */
const statusMap: Record<string, BadgeStatus> = {
  pending: 'Pending',
  needsinfo: 'Pending',
  reported: 'Pending',
  verified: 'Verified',
  approved: 'Verified',
  confirmed: 'Verified',
  pledged: 'Ongoing',
  sorted: 'Ongoing',
  ongoing: 'Ongoing',
  distributing: 'Ongoing',
  in_progress: 'Ongoing',
  // "Received" is always green: the goods reached the barangay.
  received: 'Completed',
  completed: 'Completed',
  delivered: 'Completed',
  resolved: 'Completed',
  merged: 'Waiting',
  rejected: 'Rejected',
  cancelled: 'Rejected',
  urgent: 'Urgent',
  waiting: 'Waiting',
  queued: 'Waiting',
  priority: 'Priority',
  prioritized: 'Priority',
};

export function toBadgeStatus(status: string): BadgeStatus {
  return statusMap[status.toLowerCase()] ?? 'Waiting';
}

/**
 * Display label for any backend status string, localised. Keeps the backend's
 * own word where one exists (e.g. "Distributing"), so the badge reads exactly
 * what the barangay recorded.
 */
export function statusLabel(status: string): string {
  const key = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  return tDynamic(`status.${key}`, key);
}

export interface StatusBadgeProps {
  status: string;
  /** Override the visible label (still uses the status colours). */
  label?: string;
  className?: string;
  testID?: string;
}

/** React Native Reusables Badge keyed by backend status: icon + word, ink text on the family tint. */
export function StatusBadge({ status, label, className, testID }: StatusBadgeProps) {
  const variant = toBadgeStatus(status);
  const s = styles[variant];
  const text = label ?? statusLabel(status);
  return (
    <Badge
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      className={cn(
        'max-w-full shrink flex-row items-center justify-start gap-1.5 self-start rounded-pill border-transparent px-2.5 py-1',
        s.box,
        className,
      )}
    >
      <Icon name={s.icon} size={16} color={s.ink} strokeWidth={2.2} />
      <Text variant="label" weight="semibold" className={cn('shrink', s.text)}>
        {text}
      </Text>
    </Badge>
  );
}
