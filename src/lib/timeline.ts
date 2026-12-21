import type { TimelineEntry } from '@/types/domain';

import { formatDateTime } from './format';

export const REQUEST_STEPS = [
  'submitted',
  'verified',
  'prioritized',
  'assigned',
  'completed',
] as const;
export const DONATION_STEPS = [
  'pledged',
  'received',
  'sorted',
  'distributing',
  'completed',
] as const;

export type StepState = 'done' | 'now' | 'todo' | 'rejected';

export interface TimelineStep {
  key: string;
  label: string;
  /** "Reyes · Oct 14, 9:40 AM" for recorded steps, "—" for future ones. */
  detail: string;
  state: StepState;
  at: string | null;
  by: string | null;
}

/**
 * Turn the backend's `timeline[]` (only steps that actually happened) into the
 * full tracker. The most recent recorded step is "now" (what's happening),
 * earlier ones are "done", later canonical steps are "todo". A `rejected`
 * entry ends the tracker there. Labels come from `label(key)` so this stays
 * pure and testable; timestamps and actors are shown exactly as recorded.
 */
export function buildTimeline(
  canonical: readonly string[],
  entries: TimelineEntry[],
  label: (key: string) => string,
  opts: { detailFor?: (entry: TimelineEntry) => string | null } = {},
): TimelineStep[] {
  const byStep = new Map(entries.map((e) => [e.step, e]));
  // Rejection and cancellation both end the tracker where they happened.
  const endKey = byStep.has('rejected') ? 'rejected' : byStep.has('cancelled') ? 'cancelled' : null;
  const rejected = endKey ? byStep.get(endKey) : undefined;
  const recorded = canonical.filter((k) => byStep.has(k));
  const lastRecorded = recorded[recorded.length - 1];
  const finalStep = canonical[canonical.length - 1];

  const detail = (e: TimelineEntry) => {
    const custom = opts.detailFor?.(e);
    if (custom) return custom;
    const when = e.at ? formatDateTime(e.at) : null;
    return [e.by, e.note, when].filter(Boolean).join(' · ') || '—';
  };

  const steps: TimelineStep[] = [];
  for (const key of canonical) {
    const e = byStep.get(key);
    if (e) {
      const isCurrent = key === lastRecorded && key !== finalStep && !rejected;
      steps.push({
        key,
        label: label(key),
        detail: detail(e),
        state: isCurrent ? 'now' : 'done',
        at: e.at,
        by: e.by ?? null,
      });
    } else if (rejected) {
      break;
    } else {
      steps.push({ key, label: label(key), detail: '—', state: 'todo', at: null, by: null });
    }
  }
  if (rejected && endKey) {
    steps.push({
      key: endKey,
      label: label(endKey),
      detail: detail(rejected),
      state: 'rejected',
      at: rejected.at,
      by: rejected.by ?? null,
    });
  }
  return steps;
}
