import * as SecureStore from 'expo-secure-store';

jest.mock('@/lib/env', () => ({ env: { backendStorageId: 'test-backend' } }));

const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
let values: Map<string, string>;
let browserStorage: { getItem: jest.Mock; setItem: jest.Mock; removeItem: jest.Mock };

function loadTokens() {
  // Simulate page reloads without discarding sessionStorage.
  let tokens!: typeof import('../secureToken.web');
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    tokens = require('../secureToken.web');
  });
  return tokens;
}

beforeEach(() => {
  jest.clearAllMocks();
  values = new Map();
  browserStorage = {
    getItem: jest.fn((key: string) => values.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn((key: string) => { values.delete(key); }),
  };
  Object.defineProperty(globalThis, 'window', {
    configurable: true, value: { sessionStorage: browserStorage },
  });
});

afterEach(() => {
  if (windowDescriptor) Object.defineProperty(globalThis, 'window', windowDescriptor);
  else Reflect.deleteProperty(globalThis, 'window');
});

describe('browser token storage', () => {
  it('starts signed out without invoking the native keychain', async () => {
    const tokens = loadTokens();
    expect(await tokens.getAccessToken()).toBeNull();
    expect(await tokens.getRefreshToken()).toBeNull();
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
  });

  it('restores the same tab session after a page reload', async () => {
    await loadTokens().saveTokens({ accessToken: 'access', refreshToken: 'refresh' });
    const reloaded = loadTokens();
    expect(await reloaded.getAccessToken()).toBe('access');
    expect(await reloaded.getRefreshToken()).toBe('refresh');
    expect([...values.keys()]).toEqual([
      'test-backend.accessToken', 'test-backend.refreshToken',
    ]);
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('removes a previous refresh token when the new session has none', async () => {
    const tokens = loadTokens();
    await tokens.saveTokens({ accessToken: 'old', refreshToken: 'old-refresh' });
    await tokens.saveTokens({ accessToken: 'new' });
    expect(await tokens.getAccessToken()).toBe('new');
    expect(await tokens.getRefreshToken()).toBeNull();
  });

  it('clears both tokens on logout, including after reload', async () => {
    const tokens = loadTokens();
    await tokens.saveTokens({ accessToken: 'access', refreshToken: 'refresh' });
    await tokens.clearTokens();
    const reloaded = loadTokens();
    expect(await reloaded.getAccessToken()).toBeNull();
    expect(await reloaded.getRefreshToken()).toBeNull();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('supports sign-in and logout when browser storage is blocked', async () => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { get sessionStorage() { throw new Error('Storage blocked'); } },
    });
    const tokens = loadTokens();
    expect(await tokens.getAccessToken()).toBeNull();
    await tokens.saveTokens({ accessToken: 'access', refreshToken: 'refresh' });
    expect(await tokens.getAccessToken()).toBe('access');
    expect(await tokens.getRefreshToken()).toBe('refresh');
    await tokens.clearTokens();
    expect(await tokens.getAccessToken()).toBeNull();
    expect(await tokens.getRefreshToken()).toBeNull();
  });

  it('does not retain tokens in server-side module state', async () => {
    Reflect.deleteProperty(globalThis, 'window');
    const tokens = loadTokens();
    await tokens.saveTokens({ accessToken: 'server-token', refreshToken: 'server-refresh' });
    expect(await tokens.getAccessToken()).toBeNull();
    expect(await tokens.getRefreshToken()).toBeNull();
    await expect(tokens.clearTokens()).resolves.toBeUndefined();
  });

  it('uses memory when writes fail but reads are allowed', async () => {
    browserStorage.setItem.mockImplementation(() => { throw new Error('Quota exceeded'); });
    const tokens = loadTokens();
    await tokens.saveTokens({ accessToken: 'access', refreshToken: 'refresh' });
    expect(await tokens.getAccessToken()).toBe('access');
    expect(await tokens.getRefreshToken()).toBe('refresh');
    await tokens.clearTokens();
    expect(await tokens.getAccessToken()).toBeNull();
    expect(await tokens.getRefreshToken()).toBeNull();
  });
});
