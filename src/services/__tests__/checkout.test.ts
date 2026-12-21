import * as WebBrowser from 'expo-web-browser';

import { openCheckout } from '../payments';

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
// createURL (for the return URL) needs the app manifest, which Jest doesn't load.
jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: (path: string) => `reliefnet://${path}`,
}));

const openAuthSession = WebBrowser.openAuthSessionAsync as jest.Mock;

describe('openCheckout', () => {
  it('reads PayMongo’s cancel redirect as cancelled, not as a return to poll for 2 minutes', async () => {
    openAuthSession.mockResolvedValue({
      type: 'success',
      url: 'reliefnet://donation/paid?donationId=don-1&status=cancelled',
    });
    await expect(openCheckout('https://checkout.example/x')).resolves.toBe('cancelled');
  });

  it('reads the success redirect as returned', async () => {
    openAuthSession.mockResolvedValue({
      type: 'success',
      url: 'reliefnet://donation/paid?donationId=don-1&status=paid',
    });
    await expect(openCheckout('https://checkout.example/x')).resolves.toBe('returned');
  });

  it('reads a closed browser as dismissed', async () => {
    openAuthSession.mockResolvedValue({ type: 'cancel' });
    await expect(openCheckout('https://checkout.example/x')).resolves.toBe('dismissed');
  });
});
