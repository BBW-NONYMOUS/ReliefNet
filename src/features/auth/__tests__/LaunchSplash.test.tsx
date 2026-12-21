import { act, render } from '@testing-library/react-native';

import { LaunchSplash } from '../LaunchSplash';

jest.mock('../AuthScreen', () => ({ AuthBrand: () => null }));
jest.mock('@/i18n', () => ({ useT: () => ({ t: (key: string) => key }) }));
jest.mock('@/components/ui', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Text: require('react-native').Text,
}));

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(0);
});
afterEach(() => jest.useRealTimers());

it('keeps the splash visible while startup resources are loading', async () => {
  const onFinish = jest.fn();
  const screen = await render(<LaunchSplash ready={false} onFinish={onFinish} />);
  expect(screen.getByTestId('launch-splash')).toBeTruthy();
  await act(async () => {
    jest.advanceTimersByTime(5000);
  });
  expect(onFinish).not.toHaveBeenCalled();
  await screen.rerender(<LaunchSplash ready onFinish={onFinish} />);
  await act(async () => {
    jest.advanceTimersByTime(1);
  });
  expect(onFinish).toHaveBeenCalledTimes(1);
});

it('gives a fast startup a brief splash before revealing the app', async () => {
  const onFinish = jest.fn();
  await render(<LaunchSplash ready onFinish={onFinish} />);
  await act(async () => {
    jest.advanceTimersByTime(899);
  });
  expect(onFinish).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(1);
  });
  expect(onFinish).toHaveBeenCalledTimes(1);
});

it('cancels pending completion when unmounted', async () => {
  const onFinish = jest.fn();
  const screen = await render(<LaunchSplash ready onFinish={onFinish} />);
  await screen.unmount();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(onFinish).not.toHaveBeenCalled();
});
