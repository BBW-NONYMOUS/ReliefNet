import { cn } from '@/lib/utils';
import * as SwitchPrimitives from '@rn-primitives/switch';
import * as React from 'react';
import { Platform } from 'react-native';
import {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

// Reanimated view registered with NativeWind so className styles it.
import { AnimatedView } from '@/lib/motion';

/**
 * RELIEFNET: a 52×32 track (iOS-sized) instead of shadcn's 32×18 so the control
 * is easy to hit in the field; a hitSlop of 8 lifts the target to 48px. On
 * native the thumb slides with Reanimated (NativeWind transitions are web-only).
 */
const TRACK_W = 52;
const THUMB = 28;
const INSET = 2;
const TRAVEL = TRACK_W - THUMB - INSET * 2;

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitives.Root>) {
  return (
    <SwitchPrimitives.Root
      className={cn(
        'h-8 w-[52px] shrink-0 flex-row items-center rounded-full border border-transparent px-0.5',
        Platform.select({
          web: 'focus-visible:border-ring focus-visible:ring-ring/50 peer inline-flex outline-none transition-all focus-visible:ring-[3px] disabled:cursor-not-allowed',
        }),
        props.checked ? 'bg-primary' : 'bg-border-strong',
        props.disabled && 'opacity-50',
        className
      )}
      hitSlop={8}
      {...props}>
      {Platform.OS === 'web' ? (
        <SwitchPrimitives.Thumb
          className={cn(
            'bg-card pointer-events-none block size-7 rounded-full ring-0 transition-transform',
            props.checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      ) : (
        <NativeThumb checked={Boolean(props.checked)} />
      )}
    </SwitchPrimitives.Root>
  );
}

function NativeThumb({ checked }: { checked: boolean }) {
  const x = useSharedValue(checked ? TRAVEL : 0);
  React.useEffect(() => {
    x.set(
      withTiming(checked ? TRAVEL : 0, { duration: 160, reduceMotion: ReduceMotion.System })
    );
  }, [checked, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <SwitchPrimitives.Thumb asChild>
      <AnimatedView
        style={[{ width: THUMB, height: THUMB }, style]}
        className="bg-card rounded-full shadow-sm shadow-black/20"
      />
    </SwitchPrimitives.Thumb>
  );
}

export { Switch };
