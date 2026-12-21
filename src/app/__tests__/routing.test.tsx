import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { useAuthStore } from '@/features/auth/store';
import type { User } from '@/types/domain';

import { redirectSystemPath } from '../+native-intent';
import Index from '../index';

const user = (role: User['role']): User => ({
  id: `u-${role}`,
  role,
  fullName: role === 'donor' ? 'Maria Santos' : 'Juan Dela Cruz',
  mobile: '+639170000000',
  barangayId: 'b-1',
  purokId: role === 'resident' ? 'p-1' : null,
  avatarUrl: null,
});

const routes = {
  index: Index,
  welcome: () => <Text>Welcome screen</Text>,
  'resident/index': () => <Text>Resident home</Text>,
  'donor/index': () => <Text>Donor home</Text>,
};

// RNTL v14's `render` is async, but expo-router's `renderRouter` still calls it synchronously and
// decorates the pending promise with `getPathname()` etc. Await it so `screen` is bound first.
async function renderApp(initialUrl = '/') {
  const router = renderRouter(routes, { initialUrl });
  await (router as unknown as Promise<unknown>);
  // Wrapped: returning the thenable itself from an async function would unwrap it.
  return { router };
}

describe('auth gate redirects', () => {
  afterEach(() => useAuthStore.setState({ user: null, status: 'anonymous' }));

  it('sends signed-out users to Welcome', async () => {
    useAuthStore.setState({ user: null, status: 'anonymous' });
    const { router } = await renderApp();
    expect(await screen.findByText('Welcome screen')).toBeTruthy();
    expect(router.getPathname()).toBe('/welcome');
  });

  it('sends residents to the Resident tabs', async () => {
    useAuthStore.setState({ user: user('resident'), status: 'authenticated' });
    const { router } = await renderApp();
    expect(await screen.findByText('Resident home')).toBeTruthy();
    expect(router.getPathname()).toBe('/resident');
  });

  it('sends donors to the Donor tabs', async () => {
    useAuthStore.setState({ user: user('donor'), status: 'authenticated' });
    const { router } = await renderApp();
    expect(await screen.findByText('Donor home')).toBeTruthy();
    expect(router.getPathname()).toBe('/donor');
  });

  it('treats a cached profile without a session as signed out', async () => {
    useAuthStore.setState({ user: user('resident'), status: 'anonymous' });
    await renderApp();
    expect(await screen.findByText('Welcome screen')).toBeTruthy();
  });
});

describe('deep links (reliefnet:// and https://reliefnet.example/app/*)', () => {
  afterEach(() => useAuthStore.setState({ user: null, status: 'anonymous' }));

  it.each([
    ['reliefnet://incidents/inc-208', '/resident/incidents/inc-208'],
    ['https://reliefnet.example/app/incidents/inc-208', '/resident/incidents/inc-208'],
    ['reliefnet://requests/req-1042', '/resident/requests/req-1042'],
    ['/donations/don-311', '/donor/donations/don-311'],
    ['https://reliefnet.example/app/campaigns/c-si-flood', '/donor/campaigns/c-si-flood'],
  ])('%s → %s', (path, expected) => {
    useAuthStore.setState({ user: user('resident'), status: 'authenticated' });
    expect(redirectSystemPath({ path, initial: false })).toBe(expected);
  });

  it('returns to the donate flow after a payment, or to the donation on cold start', () => {
    expect(
      redirectSystemPath({
        path: 'reliefnet://donation/paid?donationId=9&status=paid',
        initial: false,
      }),
    ).toBe('/donor/donate/schedule');
    expect(
      redirectSystemPath({
        path: 'reliefnet://donation/paid?donationId=9&status=paid',
        initial: true,
      }),
    ).toBe('/donor/donations/9');
    expect(redirectSystemPath({ path: 'reliefnet://donation/paid', initial: true })).toBe(
      '/donor/tracking',
    );
  });

  it.each([
    'reliefnet://donations/..%2F..%2Fme%2Fdevices',
    'reliefnet://requests/..',
    'https://reliefnet.example/app/campaigns/x%3Fy',
  ])('sends a crafted detail link %s home instead of to a screen', (path) => {
    expect(redirectSystemPath({ path, initial: false })).toBe('/');
  });

  it('drops a crafted donationId from the payment return link', () => {
    expect(
      redirectSystemPath({ path: 'reliefnet://donation/paid?donationId=..%2Fx', initial: true }),
    ).toBe('/donor/tracking');
  });

  it('sends donors opening an incident link to their home', () => {
    useAuthStore.setState({ user: user('donor'), status: 'authenticated' });
    expect(redirectSystemPath({ path: 'reliefnet://incidents/inc-1', initial: true })).toBe(
      '/donor',
    );
  });

  it.each([
    ['reliefnet://resident/request?incidentId=inc-208', '/resident/request?incidentId=inc-208'],
    ['https://reliefnet.example/app/resident/requests?tab=incidents', '/resident/requests?tab=incidents'],
  ])('preserves parameters for an existing app route: %s', (path, expected) => {
    expect(redirectSystemPath({ path, initial: true })).toBe(expected);
  });
});
