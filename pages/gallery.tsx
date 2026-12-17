import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import styles from '../styles/gallery.module.css';
import ratios from '../data/gallery/ratios.json';
import SiteLogo from '../components/site-logo';
import { galleryFolder, mediaUrl, videoPreviewUrl, type GalleryMedia } from '../lib/drive-gallery';

// Mirror the masonry column breakpoints so small tiles request smaller Drive thumbnails.
const thumbnailSizes = '(max-width: 32rem) calc((100vw - 2rem) / 2), (max-width: 44.5rem) 48vw, (max-width: 59.5rem) 32vw, (max-width: 75rem) 24vw, 19vw';
const thumbnailWidths = [240, 360, 480, 640, 960];

const galleryEndpoint = process.env.NEXT_PUBLIC_GALLERY_ENDPOINT || '/api/gallery/';

// Reserve the measured Drive preview proportions before lazy images load.
const photoRatios: Record<string, string> = ratios;

function previewUrl(item: GalleryMedia, width: number) {
  if (item.resourceKey || item.kind === 'video') return mediaUrl(item, width);
  return `https://lh3.googleusercontent.com/d/${item.id}=w${width}`;
}

const GalleryThumbnail = memo(function GalleryThumbnail({ item }: { item: GalleryMedia }) {
  const [fallback, setFallback] = useState(false);
  return (
    <img
      referrerPolicy="no-referrer"
      style={{ aspectRatio: photoRatios[item.id] }}
      src={mediaUrl(item, 640)}
      srcSet={fallback ? undefined : thumbnailWidths.map(width => `${previewUrl(item, width)} ${width}w`).join(', ')}
      sizes={thumbnailSizes}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFallback(true)}
    />
  );
});

type ViewerItem = GalleryMedia & { preview: string };

function ViewerPhoto({ item, number }: { item: ViewerItem; number: number }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <img referrerPolicy="no-referrer" src={item.preview} alt="" />}
      <img
        referrerPolicy="no-referrer"
        src={mediaUrl(item, 1600)}
        alt={`Photo ${number}`}
        style={{ visibility: loaded ? 'visible' : 'hidden' }}
        onLoad={() => setLoaded(true)}
      />
    </>
  );
}

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryMedia[]>();
  const [error, setError] = useState(false);
  const [title, setTitle] = useState('Gallery');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [viewerItems, setViewerItems] = useState<ViewerItem[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const activeItem = activeIndex === null ? undefined : viewerItems[activeIndex];

  useEffect(() => {
    if (activeIndex === null || viewerItems.length < 2) return;
    const count = viewerItems.length;
    const adjacent = new Set([(activeIndex + 1) % count, (activeIndex + count - 1) % count]);
    adjacent.forEach(index => {
      const item = viewerItems[index];
      if (item.kind === 'image') {
        const image = new Image();
        image.referrerPolicy = 'no-referrer';
        image.setAttribute('fetchpriority', 'low');
        image.src = mediaUrl(item, 1600);
      }
    });
  }, [activeIndex, viewerItems]);

  function openViewer(index: number) {
    if (!items || !grid.current) return;
    // CSS columns flow down first. Read the visible positions before opening
    // the dialog and keep that order while the viewer is open.
    const orderedItems = Array.from(grid.current.children, (tile, tileIndex) => ({
      item: items[tileIndex],
      preview: tile.querySelector('img')?.currentSrc || previewUrl(items[tileIndex], 360),
      bounds: tile.getBoundingClientRect(),
    }))
      .sort((a, b) => a.bounds.top - b.bounds.top || a.bounds.left - b.bounds.left)
      .map(({ item, preview }) => ({ ...item, preview }));
    setViewerItems(orderedItems);
    setActiveIndex(orderedItems.findIndex(item => item.id === items[index].id));
    viewer.current?.showModal();
  }

  function step(direction: number) {
    const count = viewerItems.length;
    if (!count) return;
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
    <div className={`new-portfolio ${styles['gallery-portfolio']}`}>
      <Head>
        <title>{`${title} | Nurrizky Imani`}</title>
        <meta
          name="description"
          content="A photo gallery from a shared Google Drive folder."
        />
        {galleryFolder && (
          <>
            <link rel="preload" as="fetch" href={galleryEndpoint} crossOrigin="anonymous" />
            <link rel="preconnect" href="https://lh3.googleusercontent.com" />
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

      <main className={styles['gallery-page']}>
        <header className="new-article-heading blog-index-heading">
          <h1>{title}</h1>
        </header>

        {items?.length ? (
          <div className={styles['gallery-grid']} ref={grid}>
            {items.map((item, index) => {
              const label = `${item.kind === 'video' ? 'Play video' : 'View photo'} ${index + 1}`;
              return (
                <button key={item.id} className={styles['gallery-tile']} type="button" onClick={() => openViewer(index)} aria-label={label} aria-haspopup="dialog">
                  <GalleryThumbnail item={item} />
                  {item.kind === 'video' && <span aria-hidden="true" className={styles['gallery-play']}>▶</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p className={styles['gallery-status']} role="status">
            {!galleryFolder || error ? 'The photo gallery is unavailable.' : items ? 'No photos yet.' : 'Loading photos…'}
          </p>
        )}
      </main>

      <dialog
        ref={viewer}
        className={styles['gallery-viewer']}
        aria-label={`${title} media viewer`}
        onClose={() => setActiveIndex(null)}
        onKeyDown={handleViewerKey}
      >
        <button type="button" className={styles['gallery-viewer-close']} aria-label="Close viewer" onClick={() => viewer.current?.close()} />
        {(items?.length ?? 0) > 1 && (
          <>
            <button type="button" className={styles['gallery-viewer-prev']} aria-label="Previous item" onClick={() => step(-1)}>
              <span aria-hidden="true">‹</span>
            </button>
            <button type="button" className={styles['gallery-viewer-next']} aria-label="Next item" onClick={() => step(1)}>
              <span aria-hidden="true">›</span>
            </button>
          </>
        )}
        <div className={styles['gallery-viewer-stage']}>
          {activeItem?.kind === 'image' && (
            <ViewerPhoto key={activeItem.id} item={activeItem} number={(activeIndex ?? 0) + 1} />
          )}
          {activeItem?.kind === 'video' && (
            <iframe key={activeItem.id} src={videoPreviewUrl(activeItem)} title={`Video ${(activeIndex ?? 0) + 1}`} allowFullScreen />
          )}
        </div>
        {activeIndex !== null && (
          <p className={styles['gallery-viewer-count']} aria-live="polite">{activeIndex + 1} / {viewerItems.length}</p>
        )}
      </dialog>

      <footer className="new-footer">
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  );
}
