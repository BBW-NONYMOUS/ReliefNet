import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { useAuthStore } from '@/features/auth/store';

import { useAppLifecycle } from '../bootstrap';

import type { User } from '@/types/domain';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('../network', () => ({ startNetworkMonitoring: jest.fn(() => jest.fn()) }));
jest.mock('../notifications', () => ({
  configureNotificationHandler: jest.fn(),
  registerForPush: jest.fn(),
  notificationHref: () => '/resident/requests/request-1',
}));
jest.mock('../offlineQueue', () => ({
  useOutbox: (select: (s: { items: never[] }) => unknown) => select({ items: [] }),
  startOutboxSync: jest.fn(() => jest.fn()),
  processOutbox: jest.fn(),
}));

const response: Notifications.NotificationResponse = {
  actionIdentifier: 'default',
  notification: {
    date: 0,
    request: {
      identifier: 'notification-1',
      trigger: null,
      content: {
        title: null, subtitle: null, body: null, categoryIdentifier: null, sound: null,
        data: { type: 'request_status', targetId: 'request-1' },
      },
    },
  },
};

describe('notification navigation during startup', () => {
  const hydrate = useAuthStore.getState().hydrate;
  const getLast = jest.fn(() => response);
  const clearLast = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(Notifications, {
      getLastNotificationResponse: getLast,
      clearLastNotificationResponse: clearLast,
    });
    useAuthStore.setState({
      user: { id: 'resident-1', role: 'resident' } as User,
      status: 'authenticated',
      hydrate: jest.fn(async () => {}),
    });
  });

  afterEach(async () => {
    await act(() => useAuthStore.setState({ user: null, status: 'anonymous', hydrate }));
  });

  it('keeps a cold-start tap pending until the navigator has mounted', async () => {
    const view = await renderHook(({ ready }: { ready: boolean }) => useAppLifecycle(ready), {
      initialProps: { ready: false },
    });
    expect(getLast).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();

    await view.rerender({ ready: true });
    expect(router.push).toHaveBeenCalledWith('/resident/requests/request-1');
    expect(clearLast).toHaveBeenCalledTimes(1);

    await view.rerender({ ready: true });
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('does not consume a tap before authentication has finished', async () => {
    useAuthStore.setState({ status: 'loading' });
    await renderHook(() => useAppLifecycle(true));
    expect(getLast).not.toHaveBeenCalled();
    await act(() => useAuthStore.setState({ status: 'authenticated' }));
    expect(router.push).toHaveBeenCalledTimes(1);
  });
});
