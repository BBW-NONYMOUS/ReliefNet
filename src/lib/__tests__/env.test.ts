function loadEnv(extra: Record<string, unknown>) {
  jest.resetModules();
  jest.doMock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { extra } } }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../env').env;
}

describe('backend selection', () => {
  it('has no backend until API_URL is configured', () => {
    expect(loadEnv({}).apiUrl).toBe('');
  });

  it('normalises the configured backend origin', () => {
    expect(loadEnv({ apiUrl: ' http://localhost:8000/// ' }).apiUrl).toBe('http://localhost:8000');
  });

  it('isolates storage per backend environment', () => {
    const namespaces = [
      loadEnv({}).backendStorageId,
      loadEnv({ apiUrl: 'http://localhost:8000' }).backendStorageId,
      loadEnv({ apiUrl: 'https://staging.example' }).backendStorageId,
      loadEnv({ apiUrl: 'https://production.example' }).backendStorageId,
    ];
    expect(new Set(namespaces).size).toBe(4);
    expect(namespaces).not.toContain('reliefnet');
  });
});
