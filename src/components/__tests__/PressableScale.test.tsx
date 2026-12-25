import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { registerCSS } from 'react-native-css-interop/test';

import { PressableScale } from '@/components/ui';
import { AnimatedView } from '@/lib/motion';
import { useAnimatedStyle } from 'react-native-reanimated';

// The shared setup swaps Reanimated for a mock whose animated styles are plain
// objects, which hides this bug. Use the real one.
jest.unmock('react-native-reanimated');
jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated'));

function Box() {
  const style = useAnimatedStyle(() => ({ opacity: 0.5 }));
  return <AnimatedView testID="box" className="flex-row bg-card" style={style} />;
}

const css = `.flex-row { flex-direction: row } .bg-card { background-color: #ffffff }`;

describe('className on animated components', () => {
  it('PressableScale keeps its layout classes next to the press animation', async () => {
    registerCSS(css);
    await render(
      <PressableScale testID="row" className="flex-row bg-card">
        <Text>Row</Text>
      </PressableScale>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('row').props.style)).toMatchObject({
      flexDirection: 'row',
      transform: [{ scale: 1 }],
    });
  });

  it('AnimatedView keeps its classes next to an animated style', async () => {
    registerCSS(css);
    await render(<Box />);
    expect(StyleSheet.flatten(screen.getByTestId('box').props.style)).toMatchObject({
      flexDirection: 'row',
      opacity: 0.5,
    });
  });
});
