import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';
import Gallery from '../components/gallery';
import { getGallery, type GalleryData } from '../lib/gallery';

interface GalleryPageProps {
  gallery: GalleryData;
}

export default function GalleryPage({ gallery }: GalleryPageProps) {
  const { folderName, items, error } = gallery;

  return (
    <div className="new-portfolio gallery-portfolio">
      <Head>
        <title>{folderName ? `${folderName} · Gallery` : 'Photo Gallery'} | Nurrizky Imani</title>
        <meta
          name="description"
          content={`A photo gallery of ${folderName || 'a shared Drive folder'}, served from Google Drive.`}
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
            <li><Link href="/gallery/" aria-current="page">Gallery</Link></li>
          </ul>
        </nav>
      </header>

      <main className="gallery-page">
        <header className="gallery-heading">
          <h1 className="gallery-title">{folderName || 'Photo Gallery'}</h1>
          <p className="gallery-meta">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>
        </header>

        <Gallery items={items} />

        {error && (
          <div className="gallery-error" role="alert">
            <p>Could not load the photo gallery.</p>
            <p className="gallery-error-detail">{error}</p>
            <p>
              Run <code>npm run sync:gallery</code> to refresh the manifest, then rebuild.
            </p>
          </div>
        )}
      </main>

      <footer className="new-footer">
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  );
}

export const getStaticProps: GetStaticProps<GalleryPageProps> = async () => {
  const gallery = getGallery();

  return {
    props: {
      gallery,
    },
  };
};
