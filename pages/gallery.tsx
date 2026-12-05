import { useEffect, useState } from 'react';
import { galleryFolder, mediaUrl, type GalleryMedia } from '../lib/drive-gallery';

const galleryEndpoint = process.env.NEXT_PUBLIC_GALLERY_ENDPOINT || '/api/gallery/';
import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryMedia[]>();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!galleryFolder) return;
    const controller = new AbortController();

    async function loadGallery() {
      try {
        const response = await fetch(galleryEndpoint, { signal: controller.signal });
        if (!response.ok) throw new Error('Gallery request failed');
        const { items } = await response.json() as { items: GalleryMedia[] };
        for (let index = items.length - 1; index > 0; index--) {
          const other = Math.floor(Math.random() * (index + 1));
          [items[index], items[other]] = [items[other], items[index]];
        }
        if (!controller.signal.aborted) setItems(items);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }

    void loadGallery();
    return () => controller.abort();
  }, []);

  return (
    <div className="new-portfolio gallery-portfolio">
      <Head>
        <title>Photo Gallery | Nurrizky Imani</title>
        <meta
          name="description"
          content="A photo gallery from a shared Google Drive folder."
        />
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <header className="new-header">
        <SiteLogo />
        <nav aria-label="Site">
          <ul className="new-section-links">
            <li><Link href="/">Home</Link></li>
            <li><Link href="/blog/">Blog</Link></li>
          </ul>
        </nav>
      </header>

      <main className="gallery-page">
        <header className="gallery-heading">
          <h1 className="gallery-title">Photo Gallery</h1>
        </header>

        {items?.length ? (
          <div className="gallery-grid">
            {items.map((item, index) => {
              const label = `${item.kind === 'video' ? 'Play video' : 'View photo'} ${index + 1} in Google Drive`;
              return (
                <a key={item.id} className="gallery-tile" href={mediaUrl(item)} aria-label={label}>
                  <img
                    src={mediaUrl(item, 640)}
                    alt=""
                    loading={index < 5 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  {item.kind === 'video' && <span aria-hidden="true" className="gallery-play">▶</span>}
                </a>
              );
            })}
          </div>
        ) : (
          <p className="gallery-status" role="status">
            {!galleryFolder || error ? 'The photo gallery is unavailable.' : items ? 'No photos yet.' : 'Loading photos…'}
            {error && galleryFolder && <> <a href={galleryFolder.url}>Open in Google Drive</a></>}
          </p>
        )}
      </main>

      <footer className="new-footer">
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  );
}
