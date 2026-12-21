import { donationTimeline, requestTimeline } from '@/features/shared/labels';
import type { TimelineEntry } from '@/types/domain';

import { formatDateTime } from '../format';
import { buildTimeline, REQUEST_STEPS } from '../timeline';

/**
 * Accuracy (objective 11): the tracker must show exactly what the backend
 * recorded — every label, timestamp and actor — and nothing it didn't.
 */
const fixture: TimelineEntry[] = [
  { step: 'submitted', at: '2026-10-14T00:12:00Z', by: 'Juan Dela Cruz' },
  { step: 'verified', at: '2026-10-14T01:40:00Z', by: 'PP Reyes' },
  { step: 'prioritized', at: '2026-10-14T03:05:00Z', by: 'Brgy. San Isidro' },
  { step: 'assigned', at: '2026-10-16T05:00:00Z', by: 'PP Reyes', note: 'In transit · ETA today 3 PM' },
];

describe('request timeline from a backend fixture', () => {
  const steps = requestTimeline({ timeline: fixture });

  it('shows every canonical step in order with the right labels', () => {
    expect(steps.map((s) => s.label)).toEqual([
      'Submitted',
      'Verified by Purok President',
      'Prioritized by Barangay',
      'Relief pack assigned',
      'Assistance completed',
    ]);
  });

  it('copies timestamps and actors exactly from the payload', () => {
    fixture.forEach((entry, i) => {
      expect(steps[i]!.at).toBe(entry.at);
      expect(steps[i]!.by).toBe(entry.by);
      expect(steps[i]!.detail).toContain(entry.by!);
      expect(steps[i]!.detail).toContain(formatDateTime(entry.at!));
    });
    expect(steps[0]!.detail).toBe('Juan Dela Cruz · Oct 14, 8:12 AM');
    expect(steps[3]!.detail).toBe('PP Reyes · In transit · ETA today 3 PM · Oct 16, 1:00 PM');
  });

  it('marks done / now / todo from what actually happened', () => {
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'done', 'now', 'todo']);
    expect(steps[4]).toMatchObject({ detail: '—', at: null, by: null });
  });

  it('marks everything done when completed', () => {
    const done = requestTimeline({
      timeline: [...fixture, { step: 'completed', at: '2026-10-16T07:00:00Z', by: 'PP Reyes' }],
    });
    expect(done.every((s) => s.state === 'done')).toBe(true);
  });

  it('stops at a rejection and shows its reason', () => {
    const rejected = requestTimeline({
      timeline: [
        fixture[0]!,
        { step: 'rejected', at: '2026-10-14T02:00:00Z', by: 'PP Reyes', note: 'Not within affected area' },
      ],
    });
    expect(rejected.map((s) => [s.key, s.state])).toEqual([
      ['submitted', 'done'],
      ['rejected', 'rejected'],
    ]);
    expect(rejected[1]!.detail).toContain('Not within affected area');
  });

  it('never invents a step the backend did not send', () => {
    const steps2 = buildTimeline(REQUEST_STEPS, [fixture[0]!], (k) => k);
    expect(steps2.filter((s) => s.state !== 'todo').map((s) => s.key)).toEqual(['submitted']);
  });
});

describe('donation timeline', () => {
  it('reports distribution progress from the same numbers as the beneficiary list', () => {
    const steps = donationTimeline({
      status: 'Distributing',
      packsDistributed: 3,
      packsTotal: 5,
      timeline: [
        { step: 'pledged', at: '2026-10-14T06:10:00Z', by: 'Maria Santos' },
        { step: 'received', at: '2026-10-15T01:00:00Z', by: 'Checked in by M. Santos' },
        { step: 'sorted', at: '2026-10-15T02:00:00Z', by: 'Inventory #INV-77' },
        { step: 'distributing', at: '2026-10-15T05:00:00Z', by: 'PP Reyes' },
      ],
    });
    expect(steps.map((s) => s.label)).toEqual([
      'Pledged',
      'Received at Brgy. hall',
      'Sorted into relief packs',
      'Distributing to households',
      'Completed',
    ]);
    expect(steps[3]).toMatchObject({ state: 'now', detail: '3 of 5 packs distributed · PP Reyes' });
  });
});
