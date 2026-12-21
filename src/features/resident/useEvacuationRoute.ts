import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';

import { getPermissionStatus, type Coords } from '@/services/location';
import { queryKeys } from '@/services/queryClient';
import { fetchRoute, haversineM, snapCoords, type TravelMode } from '@/services/routing';

export type LocationState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'ok'; coords: Coords }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' };

/** Ignore fixes closer than this to the last one used for routing. */
const REROUTE_AFTER_M = 60;

/**
 * Follows the resident while the evacuation screen is open and exposes the
 * position used for routing. The position only moves after a meaningful
 * change so the route is not re-fetched on every GPS wobble.
 */
export function useLiveLocation(): LocationState & { request: () => Promise<void> } {
  const [state, setState] = useState<LocationState>({ status: 'idle' });
  const sub = useRef<Location.LocationSubscription | null>(null);
  const lastUsed = useRef<Coords | null>(null);
  const mounted = useRef(true);
  const silentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const accept = (lat: number, lng: number) => {
    const next = { lat, lng };
    if (lastUsed.current && haversineM(lastUsed.current, next) < REROUTE_AFTER_M) return;
    lastUsed.current = next;
    setState({ status: 'ok', coords: next });
  };

  const start = async () => {
    setState((s) => (s.status === 'ok' ? s : { status: 'locating' }));
    try {
      const last = await Location.getLastKnownPositionAsync();
      if (last) accept(last.coords.latitude, last.coords.longitude);
      if (!mounted.current) return;
      const watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 20, timeInterval: 5_000 },
        (pos) => accept(pos.coords.latitude, pos.coords.longitude),
      );
      // Left the screen while the watcher was starting: cleanup already ran, so stop it
      // here or high-accuracy GPS keeps running for the rest of the session.
      if (!mounted.current) {
        watcher.remove();
        return;
      }
      sub.current?.remove();
      sub.current = watcher;
      // No cached fix and the watcher stays silent (indoors, GPS off): say so.
      if (silentTimer.current) clearTimeout(silentTimer.current);
      silentTimer.current = setTimeout(
        () => setState((s) => (s.status === 'locating' ? { status: 'unavailable' } : s)),
        15_000,
      );
    } catch {
      setState((s) => (s.status === 'ok' ? s : { status: 'unavailable' }));
    }
  };

  const request = async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      setState({ status: 'denied', canAskAgain: perm.canAskAgain });
      return;
    }
    await start();
  };

  useEffect(() => {
    let cancelled = false;
    mounted.current = true;
    (async () => {
      const perm = await getPermissionStatus();
      if (cancelled) return;
      if (perm.granted) await start();
      else setState({ status: 'denied', canAskAgain: perm.canAskAgain });
    })();
    return () => {
      cancelled = true;
      mounted.current = false;
      sub.current?.remove();
      sub.current = null;
      if (silentTimer.current) clearTimeout(silentTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ...state, request };
}

/**
 * Road route from the resident to a centre. Cached per snapped origin so a
 * centre tapped twice does not hit the routing server twice; kept for the
 * day like other queries so the last route still draws offline.
 */
export function useEvacuationRoute(from: Coords | null, to: Coords | null, mode: TravelMode) {
  const origin = from ? snapCoords(from) : null;
  return useQuery({
    queryKey: origin && to ? queryKeys.route(origin, to, mode) : ['route', 'none'],
    queryFn: () => fetchRoute(origin!, to!, mode),
    enabled: Boolean(origin && to),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}
