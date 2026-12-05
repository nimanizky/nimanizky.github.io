import { useEffect, useState } from 'react';
import config from '../data/gallery/config.json';
import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';
import Gallery from '../components/gallery';
import { getGallery, type GalleryItem } from '../lib/gallery';

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    getGallery(config.folderUrl, process.env.NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY || '', controller.signal)
      .then(setItems)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load the gallery.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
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
        {/* Originals carry GPS EXIF; keep the gallery out of search indexes. */}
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
          <p className="gallery-meta">
            {loading ? 'Loading…' : error ? '' : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
          </p>
        </header>

        {!loading && !error && <Gallery items={items} />}

        {error && (
          <div className="gallery-error" role="alert">
            <p>Could not load the photo gallery.</p>
            <p className="gallery-error-detail">{error}</p>
          </div>
        )}
      </main>

      <footer className="new-footer">
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  );
}

