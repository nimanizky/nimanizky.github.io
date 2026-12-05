import config from '../data/gallery/config.json';

function getDriveFolder(folderUrl: string) {
  try {
    const folder = new URL(folderUrl.trim());
    if (folder.origin !== 'https://drive.google.com') return null;

    const folderId = folder.pathname.match(/\/folders\/([\w-]+)\/?$/)?.[1]
      || (folder.pathname === '/open' ? folder.searchParams.get('id') : null);
    if (!folderId || !/^[\w-]+$/.test(folderId)) return null;

    const embed = new URL('/embeddedfolderview', folder.origin);
    embed.searchParams.set('id', folderId);
    const resourceKey = folder.searchParams.get('resourcekey');
    if (resourceKey) embed.searchParams.set('resourcekey', resourceKey);
    embed.hash = 'grid';

    return { url: folder.href, embedUrl: embed.href };
  } catch {
    return null;
  }
}

export const galleryFolder = getDriveFolder(config.folderUrl);

export interface GalleryMedia {
  id: string;
  kind: 'image' | 'video';
  resourceKey: string | null;
}

export function mediaUrl(media: GalleryMedia, width?: number) {
  const url = new URL(width ? '/thumbnail' : `/file/d/${media.id}/view`, 'https://drive.google.com');
  if (width) {
    url.searchParams.set('id', media.id);
    url.searchParams.set('sz', `w${width}`);
  }
  if (media.resourceKey) url.searchParams.set('resourcekey', media.resourceKey);
  return url.href;
}
