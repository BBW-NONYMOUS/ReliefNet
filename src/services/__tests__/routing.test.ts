import { __setOnlineForTests } from '../network';
import {
  estimateDuration,
  fetchRoute,
  formatDistance,
  formatDuration,
  haversineM,
  snapCoords,
} from '../routing';

const hall = { lat: 14.5995, lng: 120.9842 };
const school = { lat: 14.6042, lng: 120.9822 };

describe('geo helpers', () => {
  it('measures great-circle distance', () => {
    // ~560 m between the two points (checked against an online calculator).
    expect(haversineM(hall, school)).toBeGreaterThan(540);
    expect(haversineM(hall, school)).toBeLessThan(580);
    expect(haversineM(hall, hall)).toBe(0);
  });

  it('formats distances for residents', () => {
    expect(formatDistance(42)).toBe('40 m');
    expect(formatDistance(850)).toBe('850 m');
    expect(formatDistance(2_400)).toBe('2.4 km');
    expect(formatDistance(12_600)).toBe('13 km');
  });

  it('formats durations', () => {
    expect(formatDuration(20)).toBe('1 min');
    expect(formatDuration(35 * 60)).toBe('35 min');
    expect(formatDuration(70 * 60)).toBe('1 h 10 min');
    expect(formatDuration(120 * 60)).toBe('2 h');
  });

  it('estimates walking slower than driving', () => {
    expect(estimateDuration(1000, 'walk')).toBeGreaterThan(estimateDuration(1000, 'drive'));
  });

  it('snaps coordinates so GPS jitter shares a cache key', () => {
    expect(snapCoords({ lat: 14.59951, lng: 120.98424 })).toEqual(
      snapCoords({ lat: 14.59949, lng: 120.98416 }),
    );
  });
});

describe('fetchRoute', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    __setOnlineForTests(true);
  });

  it('returns the OSRM road geometry with the true endpoints attached', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        code: 'Ok',
        routes: [
          {
            distance: 640,
            duration: 95,
            geometry: {
              coordinates: [
                [120.9841, 14.5996],
                [120.983, 14.602],
                [120.9823, 14.6041],
              ],
            },
          },
        ],
      }),
    });

    const route = await fetchRoute(hall, school, 'drive');
    expect(route.source).toBe('road');
    expect(route.distanceM).toBe(640);
    expect(route.durationS).toBe(95);
    expect(route.coords[0]).toEqual(hall);
    expect(route.coords[route.coords.length - 1]).toEqual(school);
    expect(route.coords[1]).toEqual({ lat: 14.5996, lng: 120.9841 });
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      '/route/v1/driving/120.9842,14.5995;120.9822,14.6042',
    );
  });

  it('estimates walking time from the road distance', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        code: 'Ok',
        routes: [
          {
            distance: 1250,
            duration: 100,
            geometry: {
              coordinates: [
                [120.9842, 14.5995],
                [120.9822, 14.6042],
              ],
            },
          },
        ],
      }),
    });
    const route = await fetchRoute(hall, school, 'walk');
    expect(route.durationS).toBe(1250 / 1.25);
  });

  it('falls back to a straight line when the server fails', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    const route = await fetchRoute(hall, school, 'walk');
    expect(route.source).toBe('straight');
    expect(route.coords).toEqual([hall, school]);
    expect(route.distanceM).toBeCloseTo(haversineM(hall, school));
  });

  it('falls back to a straight line when OSRM finds no route', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ code: 'NoRoute' }) });
    expect((await fetchRoute(hall, school, 'drive')).source).toBe('straight');
  });

  it('does not call the network while offline', async () => {
    __setOnlineForTests(false);
    const route = await fetchRoute(hall, school, 'drive');
    expect(route.source).toBe('straight');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
