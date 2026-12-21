import { AnimatedView, REFLOW, useEnter } from '@/lib/motion';

import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface RevealProps {
  children: ReactNode;
  /** Position in the screen's stagger order (0 = first). */
  index?: number;
  /** Extra delay before this block's slot in the stagger, ms. */
  delay?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Fades and lifts its content in on mount, staggered by `index`, and slides
 * smoothly when blocks around it change size. For screen content the user is
 * waiting on — never rows of a virtualized list (they recycle and would replay).
 */
export function Reveal({ children, index = 0, delay = 0, className, style, testID }: RevealProps) {
  const entering = useEnter(index, delay);
  return (
    <AnimatedView
      testID={testID}
      entering={entering}
      layout={REFLOW}
      className={className}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}
