import * as Location from 'expo-location';

export interface Coords {
  lat: number;
  lng: number;
}

export type LocationResult =
  | { status: 'ok'; coords: Coords; label: string | null }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' };

export async function getPermissionStatus() {
  return Location.getForegroundPermissionsAsync();
}

/**
 * One-shot foreground fix for pinning an incident. Falls back to the last known
 * position when a fresh fix times out (common indoors during storms).
 */
export async function locateOnce(): Promise<LocationResult> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) return { status: 'denied', canAskAgain: perm.canAskAgain };

  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((r) => {
        timer = setTimeout(() => r(null), 12_000);
      }),
    ])
      // A failed fresh fix (provider unavailable indoors) also falls back to last known.
      .catch(() => null)
      .finally(() => clearTimeout(timer));
    const fix = pos ?? (await Location.getLastKnownPositionAsync());
    if (!fix) return { status: 'unavailable' };
    const coords = { lat: fix.coords.latitude, lng: fix.coords.longitude };
    return { status: 'ok', coords, label: await reverseLabel(coords) };
  } catch {
    return { status: 'unavailable' };
  }
}

/** "Creekside Rd., San Isidro" — best effort; null when offline or unknown. */
export async function reverseLabel({ lat, lng }: Coords): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    if (!place) return null;
    return [place.street ?? place.name, place.district ?? place.subregion].filter(Boolean).join(', ') || null;
  } catch {
    return null;
  }
}
