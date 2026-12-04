import fs from 'fs';
import path from 'path';

// Public Google Drive photo gallery (read-only).
//
// The gallery reads a committed manifest (data/gallery/manifest.json) produced
// by `scripts/sync-gallery.mjs` against the folder configured in
// data/gallery/config.json. The manifest is seeded from the public folder so the
// gallery builds and renders without any credentials. Running the sync script
// with a GOOGLE_DRIVE_API_KEY refreshes the manifest (see README).
//
// Privacy/security notes:
//   - GOOGLE_DRIVE_API_KEY is only consumed server-side (build/sync), never
//     embedded in the client bundle.
//   - Original files are never linked or downloadable. Images are served via
//     Google's resized proxy (lh3.googleusercontent.com/d/{id}=w{width}); the
//     full-size `=w1600` variant is the largest exposed, and the page is marked
//     noindex to keep EXIF-bearing originals out of search engines.

const MANIFEST_PATH = path.join(process.cwd(), 'data', 'gallery', 'manifest.json');

const THUMB_WIDTH = 400;
const FULL_WIDTH = 1600;

export interface GalleryManifestItem {
  id: string;
  name: string;
  mimeType: string;
  // Normalized preview dimensions (a 400px-wide preview), used for the masonry
  // aspect ratio and to reserve layout space before the image finishes loading.
  width: number;
  height: number;
  createdAt: number;
  size: number;
  // Optional Drive resource key for shared-with-link items that require one.
  resourceKey?: string | null;
}

export interface GalleryManifest {
  folderId: string;
  folderName: string;
  syncedAt: string;
  source: string;
  items: GalleryManifestItem[];
}

export interface GalleryItem {
  id: string;
  name: string;
  title: string;
  kind: 'image' | 'video';
  mimeType: string;
  width: number;
  height: number;
  createdAt: number;
  size: number;
  thumb: string;
  full: string;
  preview: string | null;
  srcset: string;
}

export interface GalleryData {
  folderId: string;
  folderName: string;
  syncedAt: string;
  source: string;
  items: GalleryItem[];
  // Set when the manifest is missing or malformed; the page renders this as an
  // error state instead of crashing the static build.
  error?: string;
}

function readManifest(): GalleryManifest {
  const raw = fs.readFileSync(MANIFEST_PATH, 'utf8');
  const parsed = JSON.parse(raw) as GalleryManifest;

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
    throw new Error(`Invalid gallery manifest at ${MANIFEST_PATH}: missing "items" array`);
  }

  return parsed;
}

function resourceKeySuffix(resourceKey?: string | null): string {
  return resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : '';
}

function cleanTitle(name: string): string {
  return name.replace(/\.(jpe?g|png|gif|webp|mov|mp4)$/i, '').replace(/_Original$/i, '');
}

function toGalleryItem(item: GalleryManifestItem): GalleryItem {
  const isVideo = item.mimeType.startsWith('video/');

  if (isVideo) {
    const key = resourceKeySuffix(item.resourceKey);
    const thumb = `https://drive.google.com/thumbnail?id=${item.id}&sz=w${THUMB_WIDTH}${key}`;
    const preview = `https://drive.google.com/file/d/${item.id}/preview${item.resourceKey ? `?resourcekey=${encodeURIComponent(item.resourceKey)}` : ''}`;

    return {
      id: item.id,
      name: item.name,
      title: cleanTitle(item.name),
      kind: 'video',
      mimeType: item.mimeType,
      width: item.width || 16,
      height: item.height || 9,
      createdAt: item.createdAt,
      size: item.size,
      thumb,
      full: thumb,
      preview,
      srcset: thumb,
    };
  }

  const thumb = `https://lh3.googleusercontent.com/d/${item.id}=w${THUMB_WIDTH}`;
  const full = `https://lh3.googleusercontent.com/d/${item.id}=w${FULL_WIDTH}`;
  const srcset = [
    `https://lh3.googleusercontent.com/d/${item.id}=w${THUMB_WIDTH} ${THUMB_WIDTH}w`,
    `https://lh3.googleusercontent.com/d/${item.id}=w800 800w`,
    `https://lh3.googleusercontent.com/d/${item.id}=w${FULL_WIDTH} ${FULL_WIDTH}w`,
  ].join(', ');

  return {
    id: item.id,
    name: item.name,
    title: cleanTitle(item.name),
    kind: 'image',
    mimeType: item.mimeType,
    width: item.width || 4,
    height: item.height || 3,
    createdAt: item.createdAt,
    size: item.size,
    thumb,
    full,
    preview: null,
    srcset,
  };
}

const byNameAscending = (a: GalleryManifestItem, b: GalleryManifestItem) =>
  a.name.localeCompare(b.name, undefined, { numeric: true });

export function getGallery(): GalleryData {
  const fallback = {
    folderId: '',
    folderName: 'Photo Gallery',
    syncedAt: '',
    source: 'error',
    items: [],
  };

  try {
    const manifest = readManifest();
    const items = [...manifest.items].sort(byNameAscending).map(toGalleryItem);

    return {
      folderId: manifest.folderId,
      folderName: manifest.folderName || fallback.folderName,
      syncedAt: manifest.syncedAt,
      source: manifest.source,
      items,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ...fallback, error: message };
  }
}
