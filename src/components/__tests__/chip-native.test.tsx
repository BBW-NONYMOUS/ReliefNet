import { render, screen } from '@testing-library/react-native';
import { registerCSS } from 'react-native-css-interop/test';

import { Chip } from '../ui/Chip';

// NativeWind's shadow utilities introduce a CSS-variable provider. Adding one
// after mount remounts the control and its development diagnostic traverses
// React Navigation's context getters, throwing a misleading navigation error.
it('changes chip selection without upgrading the native component or losing its identity', async () => {
  registerCSS('.shadow-xs { --tw-shadow: 0 1px 2px black; }');
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    const view = await render(<Chip label="Food" selected role="radio" testID="chip" />);
    const original = screen.getByTestId('chip');
    await view.rerender(<Chip label="Food" selected={false} role="radio" testID="chip" />);
    expect(screen.getByTestId('chip')).toBe(original);
    expect(original.props.accessibilityState.checked).toBe(false);
    expect(log.mock.calls.flat().join(' ')).not.toContain('CssInterop upgrade warning');
  } finally {
    log.mockRestore();
  }
});
