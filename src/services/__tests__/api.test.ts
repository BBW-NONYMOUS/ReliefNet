import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@/lib/env';

import { api, ApiError, configureApiSession, isNetworkError, pathId } from '../api';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from '../secureToken';

jest.mock('@/lib/env', () => ({ env: { apiUrl: '' } }));
jest.mock('../secureToken', () => ({
  getAccessToken: jest.fn(async () => null),
  getRefreshToken: jest.fn(),
  saveTokens: jest.fn(),
  clearTokens: jest.fn(),
}));

it('blocks unconfigured requests before transport and does not queue them as offline work', async () => {
  const adapter = jest.fn();
  try {
    await api.post('/incidents', {}, { adapter: adapter as AxiosAdapter });
    throw new Error('Expected a configuration error');
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'configuration' });
    expect(isNetworkError(error)).toBe(false);
  }
  expect(adapter).not.toHaveBeenCalled();
});

it('allows requests when the real backend is configured', async () => {
  env.apiUrl = 'http://localhost:8000';
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    data: { data: [] },
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  }));
  try {
    await api.get('/locations', { adapter });
    expect(adapter).toHaveBeenCalledTimes(1);
  } finally {
    env.apiUrl = '';
  }
});

describe('session recovery', () => {
  const originalAdapter = api.defaults.adapter;
  beforeEach(() => {
    jest.clearAllMocks();
    env.apiUrl = 'http://localhost:8000';
    configureApiSession(() => 'u-juan');
    jest.mocked(getAccessToken).mockResolvedValue('access-old');
    jest.mocked(getRefreshToken).mockResolvedValue('refresh-old');
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    env.apiUrl = '';
    configureApiSession(() => undefined);
  });

  function unauthorized(config: InternalAxiosRequestConfig) {
    return new AxiosError('Expired', 'ERR_BAD_REQUEST', config, undefined, {
      data: { message: 'Expired' },
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config,
    });
  }

  it('reads the wrapped Laravel token pair then retries the request', async () => {
    let calls = 0;
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh')
        return {
          data: { data: { accessToken: 'new-access', refreshToken: 'new-refresh' } },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      if (++calls === 1) throw unauthorized(config);
      return {
        data: { data: { id: 'u-juan' } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    await expect(api.get('/me')).resolves.toMatchObject({ status: 200 });
    expect(saveTokens).toHaveBeenCalledWith({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
    expect(clearTokens).not.toHaveBeenCalled();
    expect(calls).toBe(2);
  });

  it('keeps the saved login when refresh loses connectivity', async () => {
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') throw new AxiosError('Wi-Fi lost', 'ERR_NETWORK', config);
      throw unauthorized(config);
    };
    await expect(api.get('/me')).rejects.toMatchObject({ kind: 'network' });
    expect(clearTokens).not.toHaveBeenCalled();
    expect(saveTokens).not.toHaveBeenCalled();
  });

  it('keeps the login when the refresh server is temporarily unavailable', async () => {
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh')
        throw new AxiosError('Unavailable', 'ERR_BAD_RESPONSE', config, undefined, {
          data: { message: 'Try later' },
          status: 503,
          statusText: 'Unavailable',
          headers: {},
          config,
        });
      throw unauthorized(config);
    };
    await expect(api.get('/me')).rejects.toMatchObject({ kind: 'server', status: 503 });
    expect(clearTokens).not.toHaveBeenCalled();
  });

  it('refuses to upload an outbox item owned by another account', async () => {
    const adapter = jest.fn();
    await expect(
      api.post('/incidents', {}, { adapter, ...{ _ownerId: 'u-ana' } }),
    ).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(adapter).not.toHaveBeenCalled();
  });
});

describe('pathId', () => {
  it.each(['42', 'don-311', 'c_si_flood', 7])('accepts the plain id %p', (id) => {
    expect(pathId(id)).toBe(String(id));
  });

  it.each(['..', '.', '../me', '..%2Fme%2Fdevices', 'a/b', 'x?y=1', '', 'a'.repeat(65)])(
    'rejects %p before any request is built',
    (id) => {
      expect(() => pathId(id)).toThrow(ApiError);
    },
  );
});
