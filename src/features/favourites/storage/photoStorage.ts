import { Directory, File, Paths } from 'expo-file-system';

/**
 * Journal photos are copied out of the image picker's temporary cache into the
 * app's private document directory, one folder per user:
 *   <documents>/journal-photos/<userKey>/<articleId>-<timestamp>.<ext>
 * The document directory survives restarts and is removed only when the app is uninstalled.
 */
const ROOT_FOLDER = 'journal-photos';

function userDirectory(ownerKey: string): Directory {
  return new Directory(Paths.document, ROOT_FOLDER, ownerKey);
}

function extensionOf(uri: string): string {
  const match = /\.(jpe?g|png|webp|heic|heif)(?:\?|$)/i.exec(uri);
  return match ? match[1].toLowerCase() : 'jpg';
}

/** Copies a picked image into permanent storage and returns its new `file://` URI. */
export async function persistPhoto(ownerKey: string, articleId: number, sourceUri: string, now = Date.now()): Promise<string> {
  const directory = userDirectory(ownerKey);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  const destination = new File(directory, `${articleId}-${now}.${extensionOf(sourceUri)}`);
  await new File(sourceUri).copy(destination);
  return destination.uri;
}

/** True only for files OrbitLog itself stored, so cleanup can never delete anything else. */
export function isManagedPhoto(uri: string): boolean {
  const root = new Directory(Paths.document, ROOT_FOLDER).uri;
  return uri.startsWith(root);
}

/** Deletes a stored photo. Missing files and foreign URIs are ignored; never throws. */
export function deletePhoto(uri: string | undefined): void {
  if (!uri || !isManagedPhoto(uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best-effort cleanup: a leftover file is harmless, a crash is not.
  }
}

/** Whether a stored photo is still on disk (it can disappear if storage is cleared). */
export function photoExists(uri: string | undefined): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}
