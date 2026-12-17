import type { NextApiRequest, NextApiResponse } from 'next';
import { galleryFolder, type GalleryMedia } from '../../lib/drive-gallery';

function readMedia(html: string) {
  // The public Drive embed is HTML, so fail explicitly if its listing changes.
  if (!/class="flip-entries"/.test(html)) throw new Error('Drive listing unavailable');
  const entries = html.split(/<div class="flip-entry" id="entry-/).slice(1);
  const items = new Map<string, GalleryMedia>();

  for (const entry of entries) {
    const id = entry.match(/^([\w-]+)"/)?.[1];
    const kind = entry.match(/\/16\/type\/(image|video)\//)?.[1];
    if (!id || (kind !== 'image' && kind !== 'video')) continue;

    const link = entry.match(/href="(https:\/\/drive\.google\.com\/file\/d\/[^"]+)"/)?.[1];
    const resourceKey = link ? new URL(link.replace(/&amp;/g, '&')).searchParams.get('resourcekey') : null;
    items.set(id, { id, kind, resourceKey });
  }

  return Array.from(items.values());
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Static mirrors can read this endpoint. It only lists the configured public folder.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!galleryFolder) return res.status(503).json({ error: 'Gallery not configured' });

  try {
    const response = await fetch(galleryFolder.embedUrl, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Drive listing unavailable');
    const html = await response.text();
    const title = html.match(/<title>([^<]*)<\/title>/i)?.[1].trim();
    const items = readMedia(html);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.setHeader('CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).json({ title, items });
  } catch {
    return res.status(502).json({ error: 'Could not load the public Drive folder' });
  }
}
