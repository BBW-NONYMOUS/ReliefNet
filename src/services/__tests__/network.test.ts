import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

import { startNetworkMonitoring } from '../network';

jest.mock('@/lib/env', () => ({ env: { apiUrl: 'http://192.168.1.101:8001' } }));

it('checks the configured backend and database instead of trusting Wi-Fi alone', async () => {
  jest.mocked(NetInfo.fetch).mockResolvedValue({ isConnected: true, isInternetReachable: false } as NetInfoState);
  const stop = startNetworkMonitoring();
  try {
    await Promise.resolve();
    expect(onlineManager.isOnline()).toBe(false);
    const config = jest.mocked(NetInfo.configure).mock.calls.at(-1)?.[0];
    expect(config).toMatchObject({ reachabilityUrl: 'http://192.168.1.101:8001/api/v1/health', reachabilityMethod: 'GET', useNativeReachability: false });
    const check = config!.reachabilityTest!;
    await expect(check({ status: 200, json: async () => ({ data: { service: 'reliefnet', status: 'ok', database: 'connected' } }) } as Response)).resolves.toBe(true);
    await expect(check({ status: 503 } as Response)).resolves.toBe(false);
    await expect(check({ status: 200, json: async () => { throw new Error('Captive portal HTML'); } } as unknown as Response)).resolves.toBe(false);
    await expect(check({ status: 200, json: async () => ({ data: { status: 'ok' } }) } as Response)).resolves.toBe(false);
  } finally { stop(); }
});
