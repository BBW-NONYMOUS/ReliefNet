import { View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { TimelineStep } from '@/lib/timeline';

export interface StatusTimelineProps {
  steps: TimelineStep[];
  className?: string;
  testID?: string;
}

const dot: Record<TimelineStep['state'], string> = {
  done: 'border-success bg-success',
  now: 'border-primary bg-primary',
  todo: 'border-border bg-muted',
  rejected: 'border-danger bg-danger',
};

const stateWord = {
  done: 'done',
  now: 'in progress',
  todo: 'not yet',
  rejected: 'not approved',
} as const;

/**
 * Vertical tracker: done (green), now (blue), todo (grey), rejected (red).
 * Done steps get a check and "now" a ring, so state never relies on colour.
 */
export function StatusTimeline({ steps, className, testID }: StatusTimelineProps) {
  return (
    <View testID={testID} className={className} accessibilityRole="list">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <View
            key={s.key}
            testID={testID ? `${testID}-${s.key}` : undefined}
            className="flex-row gap-3"
            accessible
            accessibilityLabel={`${s.label}, ${stateWord[s.state]}${s.detail !== '—' ? `, ${s.detail}` : ''}`}
          >
            <View className="items-center">
              <View
                className={cn(
                  'mt-0.5 h-4 w-4 items-center justify-center rounded-full border-2',
                  dot[s.state],
                )}
                style={s.state === 'now' ? { boxShadow: '0 0 0 3px #E4EDF9' } : undefined}
              >
                {s.state === 'done' ? (
                  <Icon name="check" size={10} color="inverse" strokeWidth={4} />
                ) : null}
                {s.state === 'rejected' ? (
                  <Icon name="close" size={10} color="inverse" strokeWidth={4} />
                ) : null}
              </View>
              {!last ? (
                <View
                  className={cn(
                    'min-h-7 w-0.5 flex-1',
                    s.state === 'done' ? 'bg-success' : 'bg-border',
                  )}
                />
              ) : null}
            </View>
            <View className={cn('flex-1 gap-0.5', !last && 'pb-3')}>
              <Text
                variant="footnote"
                weight={s.state === 'todo' ? 'regular' : 'semibold'}
                tone={
                  s.state === 'todo' ? 'secondary' : s.state === 'rejected' ? 'danger' : 'default'
                }
                testID={testID ? `${testID}-${s.key}-label` : undefined}
              >
                {s.label}
              </Text>
              <Text
                variant="label"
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
