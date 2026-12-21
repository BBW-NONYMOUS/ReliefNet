import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Incident evidence photos: capture or pick, then downscale to ≤1600px and
 * re-encode as JPEG 0.8. Re-encoding bakes the EXIF orientation into the
 * pixels and drops all other EXIF (GPS, device serials) — the affected-area
 * pin is attached explicitly instead. Files are moved out of the cache into
 * the documents folder so photos queued offline survive until they upload.
 */

export const MAX_PHOTOS = 5;
const MAX_EDGE = 1600;

export interface LocalPhoto {
  uri: string;
  width: number;
  height: number;
}

export type PickResult =
  | { status: 'ok'; photos: LocalPhoto[] }
  | { status: 'cancelled' }
  | { status: 'denied' };

const photoDir = () => {
  const dir = new Directory(Paths.document, 'incident-photos');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
};

async function compress(asset: ImagePicker.ImagePickerAsset): Promise<LocalPhoto> {
  const { width, height } = asset;
  const scale = Math.min(1, MAX_EDGE / Math.max(width || MAX_EDGE, height || MAX_EDGE));
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (scale < 1) {
    ctx.resize(width >= height ? { width: Math.round(width * scale) } : { height: Math.round(height * scale) });
  }
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  const src = new File(saved.uri);
  const dest = new File(photoDir(), `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`);
  src.move(dest);
  return { uri: dest.uri, width: saved.width, height: saved.height };
}

export async function takePhoto(): Promise<PickResult> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return { status: 'denied' };
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1, exif: false });
  if (res.canceled) return { status: 'cancelled' };
  return { status: 'ok', photos: await Promise.all(res.assets.map(compress)) };
}

export async function pickPhotos(remaining: number): Promise<PickResult> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { status: 'denied' };
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: remaining > 1,
    selectionLimit: remaining,
    quality: 1,
    exif: false,
  });
  if (res.canceled) return { status: 'cancelled' };
  return { status: 'ok', photos: await Promise.all(res.assets.slice(0, remaining).map(compress)) };
}

/** Delete local copies once the server has them (or the user removes one). */
export function deletePhoto(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}
