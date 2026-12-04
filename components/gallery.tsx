import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { GalleryItem } from '../lib/gallery';

interface GalleryProps {
  items: GalleryItem[];
}

const TILE_SIZES = '(min-width: 48rem) 360px, (min-width: 30rem) 50vw, 100vw';

export default function Gallery({ items }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const lastFocused = useRef<HTMLElement | null>(null);

  const open = useCallback((index: number) => {
    lastFocused.current = document.activeElement as HTMLElement | null;
    setActiveIndex(index);
  }, []);

  const close = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const step = useCallback(
    (delta: number) => {
      setActiveIndex((current) => (current === null ? current : (current + delta + items.length) % items.length));
    },
    [items.length],
  );

  // Focus management + scroll lock while the lightbox is open.
  useEffect(() => {
    if (activeIndex === null) {
      document.body.style.overflow = '';
      const trigger = lastFocused.current;
      if (trigger && document.contains(trigger)) {
        trigger.focus();
      }
      lastFocused.current = null;
      return;
    }

    document.body.style.overflow = 'hidden';
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.focus();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeIndex]);

  const handleDialogKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
        return;
      }
      if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>('button, [href], iframe, [tabindex]:not([tabindex="-1"])'),
        ).filter((element) => !element.hasAttribute('disabled'));
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || active === dialog) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    },
    [close, step],
  );

  if (items.length === 0) {
    return (
      <p className="gallery-empty" role="status">
        No photos yet. Add images to the shared Drive folder and re-sync the gallery.
      </p>
    );
  }

  const activeItem = activeIndex === null ? null : items[activeIndex];

  return (
    <>
      <div className="gallery-masonry">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className="gallery-tile"
            aria-label={`${item.kind === 'video' ? 'Play' : 'View'} ${item.title}`}
            onClick={() => open(index)}
          >
            <img
              src={item.thumb}
              srcSet={item.srcset}
              sizes={TILE_SIZES}
              alt={item.title}
              loading="lazy"
              decoding="async"
              width={item.width}
              height={item.height}
              style={{ aspectRatio: `${item.width} / ${item.height}` }}
            />
            {item.kind === 'video' && (
              <span className="gallery-play" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            )}
          </button>
        ))}
      </div>

      {activeItem && (
        <div
          ref={dialogRef}
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          tabIndex={-1}
          onKeyDown={handleDialogKeyDown}
        >
          <div className="gallery-lightbox-backdrop" onClick={close} aria-hidden="true" />

          <button
            type="button"
            className="gallery-lightbox-close"
            onClick={close}
            aria-label="Close"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            className="gallery-lightbox-nav gallery-lightbox-prev"
            onClick={() => step(-1)}
            aria-label="Previous photo"
          >
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <div className="gallery-lightbox-media">
            {activeItem.kind === 'video' && activeItem.preview ? (
              <iframe
                src={activeItem.preview}
                title={activeItem.title}
                className="gallery-lightbox-video"
                allow="autoplay; fullscreen; encrypted-media"
                allowFullScreen
              />
            ) : (
              <img
                src={activeItem.full}
                alt={activeItem.title}
                className="gallery-lightbox-image"
              />
            )}
          </div>

          <button
            type="button"
            className="gallery-lightbox-nav gallery-lightbox-next"
            onClick={() => step(1)}
            aria-label="Next photo"
          >
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <p className="gallery-lightbox-caption">
            <span className="gallery-lightbox-title">{activeItem.title}</span>
            <span className="gallery-lightbox-count">
              {(activeIndex ?? 0) + 1} / {items.length}
            </span>
          </p>
        </div>
      )}
    </>
  );
}
