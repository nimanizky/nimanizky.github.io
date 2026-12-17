import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';
import { galleryFolder, mediaUrl, videoPreviewUrl, type GalleryMedia } from '../lib/drive-gallery';

// Mirror the masonry column breakpoints so small tiles request smaller Drive thumbnails.
const thumbnailSizes = '(max-width: 32rem) calc((100vw - 2rem) / 2), (max-width: 44.5rem) 48vw, (max-width: 59.5rem) 32vw, (max-width: 75rem) 24vw, 19vw';
const thumbnailWidths = [240, 360, 480, 640, 960];

const galleryEndpoint = process.env.NEXT_PUBLIC_GALLERY_ENDPOINT || '/api/gallery/';

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryMedia[]>();
  const [error, setError] = useState(false);
  const [title, setTitle] = useState('Gallery');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const activeItem = activeIndex === null ? undefined : items?.[activeIndex];

  function openViewer(index: number) {
    setActiveIndex(index);
    viewer.current?.showModal();
  }

  function step(direction: number) {
    if (!items?.length) return;
    const count = items.length;
    setActiveIndex(index => index === null ? null : (index + direction + count) % count);
  }

  function handleViewerKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  useEffect(() => {
    if (!galleryFolder) return;
    const controller = new AbortController();

    async function loadGallery() {
      try {
        const response = await fetch(galleryEndpoint, { signal: controller.signal });
        if (!response.ok) throw new Error('Gallery request failed');
        const { items, title } = await response.json() as { items: GalleryMedia[]; title?: string };
        for (let index = items.length - 1; index > 0; index--) {
          const other = Math.floor(Math.random() * (index + 1));
          [items[index], items[other]] = [items[other], items[index]];
        }
        if (!controller.signal.aborted) {
          setItems(items);
          // Decode character references from the Drive HTML title as plain text.
          if (title) {
            const decoder = document.createElement('textarea');
            decoder.innerHTML = title;
            if (decoder.value.trim()) setTitle(decoder.value.trim());
          }
        }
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
        <title>{`${title} | Nurrizky Imani`}</title>
        <meta
          name="description"
          content="A photo gallery from a shared Google Drive folder."
        />
        {galleryFolder && (
          <>
            <link rel="preload" as="fetch" href={galleryEndpoint} crossOrigin="anonymous" />
            <link rel="preconnect" href="https://drive.google.com" />
          </>
        )}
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
        <header className="new-article-heading blog-index-heading">
          <h1>{title}</h1>
        </header>

        {items?.length ? (
          <div className="gallery-grid">
            {items.map((item, index) => {
              const label = `${item.kind === 'video' ? 'Play video' : 'View photo'} ${index + 1}`;
              return (
                <button key={item.id} className="gallery-tile" type="button" onClick={() => openViewer(index)} aria-label={label} aria-haspopup="dialog">
                  <img
                    src={mediaUrl(item, 640)}
                    srcSet={thumbnailWidths.map(width => `${mediaUrl(item, width)} ${width}w`).join(', ')}
                    sizes={thumbnailSizes}
                    alt=""
                    loading={index < 5 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  {item.kind === 'video' && <span aria-hidden="true" className="gallery-play">▶</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="gallery-status" role="status">
            {!galleryFolder || error ? 'The photo gallery is unavailable.' : items ? 'No photos yet.' : 'Loading photos…'}
          </p>
        )}
      </main>

      <dialog
        ref={viewer}
        className="gallery-viewer"
        aria-label={`${title} media viewer`}
        onClose={() => setActiveIndex(null)}
        onKeyDown={handleViewerKey}
      >
        <button type="button" className="gallery-viewer-close" aria-label="Close viewer" onClick={() => viewer.current?.close()} />
        {(items?.length ?? 0) > 1 && (
          <>
            <button type="button" className="gallery-viewer-prev" aria-label="Previous item" onClick={() => step(-1)}>
              <span aria-hidden="true">‹</span>
            </button>
            <button type="button" className="gallery-viewer-next" aria-label="Next item" onClick={() => step(1)}>
              <span aria-hidden="true">›</span>
            </button>
          </>
        )}
        <div className="gallery-viewer-stage">
          {activeItem?.kind === 'image' && (
            <img key={activeItem.id} src={mediaUrl(activeItem, 1600)} alt={`Photo ${(activeIndex ?? 0) + 1}`} />
          )}
          {activeItem?.kind === 'video' && (
            <iframe key={activeItem.id} src={videoPreviewUrl(activeItem)} title={`Video ${(activeIndex ?? 0) + 1}`} allowFullScreen />
          )}
        </div>
        {activeIndex !== null && (
          <p className="gallery-viewer-count" aria-live="polite">{activeIndex + 1} / {items?.length}</p>
        )}
      </dialog>

      <footer className="new-footer">
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  );
}
