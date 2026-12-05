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

  const key = resourceKeySuffix(item.resourceKey);
  const thumb = `https://drive.google.com/thumbnail?id=${item.id}&sz=w${THUMB_WIDTH}${key}`;
  const full = `https://drive.google.com/thumbnail?id=${item.id}&sz=w${FULL_WIDTH}${key}`;
  const srcset = [
    `https://drive.google.com/thumbnail?id=${item.id}&sz=w${THUMB_WIDTH}${key} ${THUMB_WIDTH}w`,
    `https://drive.google.com/thumbnail?id=${item.id}&sz=w800${key} 800w`,
    `https://drive.google.com/thumbnail?id=${item.id}&sz=w${FULL_WIDTH}${key} ${FULL_WIDTH}w`,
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

interface DriveFile {
  id: string;
  name?: string;
  mimeType: string;
  createdTime?: string;
  size?: string;
  resourceKey?: string;
  imageMediaMetadata?: { width?: number; height?: number };
  videoMediaMetadata?: { width?: number; height?: number };
}

// A browser key is intentionally public. Restrict it to the Drive API and the
// site's HTTP referrers in Google Cloud. Only publicly shared files are listed.
export async function getGallery(folderUrl: string, apiKey: string, signal?: AbortSignal): Promise<GalleryItem[]> {
  const match = folderUrl.match(/\/folders\/([A-Za-z0-9_-]+)/);
  const folderId = match ? match[1] : (/^[A-Za-z0-9_-]+$/.test(folderUrl.trim()) ? folderUrl.trim() : '');
  if (!folderId) throw new Error('Invalid Google Drive folder link.');
  if (!apiKey) throw new Error('The Google Drive API key is not configured.');

  let resourceKey: string | null = null;
  try { resourceKey = new URL(folderUrl).searchParams.get('resourcekey'); } catch { /* Folder ID only. */ }
  const headers: Record<string, string> = {};
  if (resourceKey) headers['X-Goog-Drive-Resource-Keys'] = `${folderId}/${resourceKey}`;
  const items: GalleryItem[] = [];
  let pageToken = '';
  do {
    const url = new URL('https://www.googleapis.com/drive/v3/files');
    url.searchParams.set('q', `'${folderId}' in parents and trashed = false`);
    url.searchParams.set('fields', 'nextPageToken,files(id,name,mimeType,createdTime,size,resourceKey,imageMediaMetadata(width,height),videoMediaMetadata(width,height))');
    url.searchParams.set('pageSize', '100');
    url.searchParams.set('supportsAllDrives', 'true');
    url.searchParams.set('includeItemsFromAllDrives', 'true');
    url.searchParams.set('key', apiKey);
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url.toString(), { headers, signal, cache: 'no-store' });
    if (!response.ok) throw new Error('Unable to read this folder. Check that it is public and the Drive API key is configured.');
    const data = await response.json() as { files?: DriveFile[]; nextPageToken?: string };
    for (const file of data.files || []) {
      if (!file.id || !/^(image|video)\//.test(file.mimeType || '')) continue;
      const dimensions = file.imageMediaMetadata || file.videoMediaMetadata;
      const width = dimensions?.width || 0;
      const height = dimensions?.height || 0;
      items.push(toGalleryItem({
        id: file.id, name: file.name || file.id, mimeType: file.mimeType,
        width: width > 0 && height > 0 ? width : 400,
        height: width > 0 && height > 0 ? height : (file.mimeType.startsWith('video/') ? 225 : 400),
        createdAt: Date.parse(file.createdTime || '') || 0,
        size: Number(file.size) || 0, resourceKey: file.resourceKey,
      }));
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  // Shuffle once per visit, after all pages have been loaded.
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
