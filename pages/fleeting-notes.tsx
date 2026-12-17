import type { GetStaticProps } from 'next';
import Head from 'next/head';
import { useEffect, useMemo, useRef, useState } from 'react';
import BlogNav from '../components/blog-nav';
import { getFleetingNotes, type FleetingNote, type FleetingNotesPageData } from '../lib/fleeting-notes';

import { renderMarkdown } from '../lib/render-markdown';

type FleetingNotesProps = Omit<FleetingNotesPageData, 'notes'> & {
  notes: (Omit<FleetingNote, 'content'> & { html: string })[];
};

const INITIAL_VISIBLE_NOTES = 20;
const NOTES_PER_BATCH = 20;

export default function FleetingNotesPage({ title, description, notes }: FleetingNotesProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_NOTES);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const hasMoreNotes = visibleCount < notes.length;
  const visibleNotes = useMemo(() => notes.slice(0, visibleCount), [notes, visibleCount]);

  useEffect(() => {
    if (!hasMoreNotes || !loadMoreRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisibleCount((current) => Math.min(current + NOTES_PER_BATCH, notes.length));
          }
        });
      },
      { rootMargin: '160px 0px' }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMoreNotes, notes.length, visibleCount]);

  return (
    <>
      <Head>
        <title>{`${title} | Nurrizky Imani`}</title>
        <meta name="description" content={description} />
      </Head>

      <div className="new-portfolio">
        <BlogNav />
        <main className="new-article" aria-label={title}>
          <header className="new-article-heading">
            <h1>{title}</h1>
            <p>{description}</p>
          </header>

          {visibleNotes.length === 0 ? (
            <p>No fleeting notes yet.</p>
          ) : (
            <div className="fleeting-notes-list">
              {visibleNotes.map((note) => (
                <article key={note.id} id={note.id} className="fleeting-note">
                  <div className="fleeting-note-meta">
                    <a className="fleeting-note-anchor" href={`#${note.id}`}>
                      {note.date && /^\d{4}-\d{2}-\d{2}/.test(note.date) ? (
                        <time dateTime={note.date}>{note.displayDate ?? note.date}</time>
                      ) : (
                        <span>{note.displayDate ?? `#${note.order + 1}`}</span>
                      )}
                    </a>
                  </div>

                  {note.title && <h2 className="fleeting-note-title">{note.title}</h2>}

                  {note.html && (
                    <div className="blog-content" dangerouslySetInnerHTML={{ __html: note.html }} />
                  )}

                  {note.tags.length > 0 && (
                    <ul className="fleeting-note-tags" aria-label="Note tags">
                      {note.tags.map((tag) => (
                        <li key={tag}>#{tag}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}

          {hasMoreNotes && <div ref={loadMoreRef} className="h-px" />}
        </main>
      </div>
    </>
  );
}

export const getStaticProps: GetStaticProps<FleetingNotesProps> = async () => {
  const { notes, ...page } = getFleetingNotes();
  return {
    props: {
      ...page,
      notes: notes.map(({ content, ...note }) => ({ ...note, html: renderMarkdown(content) })),
    },
  };
};
