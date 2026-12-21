import { Badge, BadgeText } from '@/components/gluestack/badge';
import { tDynamic } from '@/i18n';
import { cn } from '@/lib/cn';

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
 * Figma badge colours, with *-ink text tones where the Figma hue fails 4.5:1
 * on its tint (see tokens.ts). Each badge also carries its label, so colour is
 * never the only signal.
 */
const styles: Record<BadgeStatus, { box: string; text: string }> = {
  Pending: { box: 'bg-warning-light', text: 'text-warning-ink' },
  Verified: { box: 'bg-primary-light', text: 'text-primary' },
  Ongoing: { box: 'bg-primary-light', text: 'text-info-ink' },
  Completed: { box: 'bg-success-light', text: 'text-success-ink' },
  Rejected: { box: 'bg-danger-light', text: 'text-danger-ink' },
  Urgent: { box: 'bg-danger', text: 'text-inverse' },
  Waiting: { box: 'bg-muted', text: 'text-text-secondary' },
  Priority: { box: 'bg-warning', text: 'text-text' },
};

/** Backend status strings (requests, donations, incidents, campaigns) → badge variant. */
const statusMap: Record<string, BadgeStatus> = {
  pending: 'Pending',
  needsinfo: 'Pending',
  pledged: 'Pending',
  verified: 'Verified',
  received: 'Verified',
  sorted: 'Ongoing',
  ongoing: 'Ongoing',
  distributing: 'Ongoing',
  in_progress: 'Ongoing',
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

/** gluestack-ui Badge keyed by backend status. */
export function StatusBadge({ status, label, className, testID }: StatusBadgeProps) {
  const variant = toBadgeStatus(status);
  const s = styles[variant];
  const text = label ?? statusLabel(status);
  return (
    <Badge
      variant="outline"
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      className={cn('self-start rounded-md border-0 px-2.5 py-1', s.box, className)}
    >
      <BadgeText
        className={cn('font-semibold text-[11px] leading-4 tracking-wide', s.text)}
        numberOfLines={1}
      >
        {text}
      </BadgeText>
    </Badge>
  );
}
