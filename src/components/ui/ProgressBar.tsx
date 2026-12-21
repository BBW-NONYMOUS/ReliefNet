import { Progress, ProgressFilledTrack } from '@/components/gluestack/progress';
import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  /** 0–1. Clamped. */
  value: number;
  size?: 'sm' | 'md';
  tone?: 'primary' | 'success' | 'inverse';
  accessibilityLabel?: string;
  className?: string;
  testID?: string;
}

/** gluestack-ui Progress track in the RELIEFNET palette. */
export function ProgressBar({
  value,
  size = 'sm',
  tone = 'primary',
  accessibilityLabel,
  className,
  testID,
}: ProgressBarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <Progress
      testID={testID}
      value={pct}
      min={0}
      max={100}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      className={cn(
        'overflow-hidden rounded-full',
        size === 'sm' ? 'h-2' : 'h-2.5',
        tone === 'inverse' ? 'bg-white/25' : 'bg-primary-light',
        className,
      )}
    >
      <ProgressFilledTrack
        className={cn(
          'rounded-full',
          tone === 'success' ? 'bg-success' : tone === 'inverse' ? 'bg-white' : 'bg-primary',
        )}
      />
    </Progress>
  );
}
