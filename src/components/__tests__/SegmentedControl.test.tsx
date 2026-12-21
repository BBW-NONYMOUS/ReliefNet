import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { registerCSS, setupAllComponents } from 'react-native-css-interop/test';

import { SegmentedControl } from '@/components/ui/SegmentedControl';

function LanguageSelector() {
  const [language, setLanguage] = useState('system');
  return (
    <SegmentedControl
      testID="language"
      value={language}
      onChange={setLanguage}
      segments={[
        { value: 'system', label: 'Auto' },
        { value: 'en', label: 'English' },
        { value: 'fil', label: 'Filipino' },
      ]}
    />
  );
}

// Full NativeWind setup + six presses: needs more than Jest's 5s default when the
// whole suite runs in parallel.
it('changes language repeatedly without upgrading the NativeWind component tree', async () => {
  setupAllComponents();
  // Shadow utilities introduce CSS variables. Adding one after the first render
  // used to remount the selector and crash while serializing navigation context.
  registerCSS(
    '.shadow-xs { --tw-shadow: 0 1px 2px rgba(18, 24, 38, 0.05); box-shadow: var(--tw-shadow); }',
  );
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    await render(<LanguageSelector />);
    for (const language of ['en', 'fil', 'system', 'fil', 'en', 'system']) {
      await fireEvent.press(screen.getByTestId(`language-${language}`));
      expect(screen.getByTestId(`language-${language}`).props.accessibilityState).toEqual({
        selected: true,
      });
    }
    expect(
      log.mock.calls.some(([message]) => String(message).includes('CssInterop upgrade warning')),
    ).toBe(false);
  } finally {
    log.mockRestore();
  }
}, 20_000);
