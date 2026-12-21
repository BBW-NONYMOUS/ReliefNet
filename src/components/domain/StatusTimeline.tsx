import { View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { TimelineStep } from '@/lib/timeline';

export interface StatusTimelineProps {
  steps: TimelineStep[];
  /** md = full-size tracker (detail screens), sm = compact (inside cards). */
  size?: 'sm' | 'md';
  className?: string;
  testID?: string;
}

const dot: Record<TimelineStep['state'], string> = {
  done: 'bg-success',
  now: 'bg-cta',
  todo: 'border-2 border-dashed border-border-strong bg-card',
  rejected: 'bg-danger',
};

const stateWord = {
  done: 'done',
  now: 'in progress',
  todo: 'not yet',
  rejected: 'not approved',
} as const;

/**
 * Vertical tracker: done (green check), now (amber ringed dot), todo (dashed
 * outline), rejected (red cross). Each state has its own shape, so it never
 * relies on colour alone.
 */
export function StatusTimeline({ steps, size = 'sm', className, testID }: StatusTimelineProps) {
  const md = size === 'md';
  const box = md ? 28 : 22;
  return (
    <View testID={testID} className={className} accessibilityRole="list">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const next = steps[i + 1];
        return (
          <View
            key={s.key}
            testID={testID ? `${testID}-${s.key}` : undefined}
            className="flex-row gap-3"
            accessible
            accessibilityLabel={`${s.label}, ${stateWord[s.state]}${s.detail !== '—' ? `, ${s.detail}` : ''}`}
          >
            <View className="items-center" style={{ width: box }}>
              <View
                className={cn('items-center justify-center rounded-full', dot[s.state])}
                style={[
                  { width: box, height: box },
                  s.state === 'now' ? { boxShadow: '0 0 0 4px #FFE0B2' } : undefined,
                ]}
              >
                {s.state === 'done' ? (
                  <Icon name="check" size={md ? 16 : 13} color="inverse" strokeWidth={3} />
                ) : null}
                {s.state === 'now' ? (
                  <View
                    className="rounded-full bg-white"
                    style={{ width: md ? 10 : 8, height: md ? 10 : 8 }}
                  />
                ) : null}
                {s.state === 'rejected' ? (
                  <Icon name="close" size={md ? 16 : 13} color="inverse" strokeWidth={3} />
                ) : null}
              </View>
              {!last ? (
                <View
                  className={cn(
                    'w-0.5 flex-1',
                    md ? 'min-h-7' : 'min-h-5',
                    s.state === 'done' && next?.state !== 'todo' ? 'bg-success' : 'bg-border',
                  )}
                />
              ) : null}
            </View>
            <View
              className={cn(
                'flex-1 gap-0.5',
                md ? 'pt-0.5' : 'pt-px',
                !last && (md ? 'pb-4' : 'pb-3'),
              )}
            >
              <Text
                variant={md ? 'body' : 'footnote'}
                weight={s.state === 'now' ? 'bold' : s.state === 'todo' ? 'medium' : 'semibold'}
                tone={
                  s.state === 'todo'
                    ? 'secondary'
                    : s.state === 'rejected'
                      ? 'danger'
                      : s.state === 'now'
                        ? 'warning'
                        : 'default'
                }
                testID={testID ? `${testID}-${s.key}-label` : undefined}
              >
                {s.label}
              </Text>
              <Text
                variant={md ? 'footnote' : 'label'}
                tone="secondary"
                testID={testID ? `${testID}-${s.key}-detail` : undefined}
              >
                {s.detail}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
