import config from '../data/gallery/config.json';
import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';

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

const folder = getDriveFolder(config.folderUrl);

export default function GalleryPage() {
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
          {folder && <a href={folder.url}>Open in Google Drive</a>}
        </header>

        {folder ? (
          <iframe
            className="gallery-embed"
            src={folder.embedUrl}
            title="Photo gallery in Google Drive"
          />
        ) : (
          <p>The photo gallery is unavailable.</p>
        )}
      </main>

      <footer className="new-footer">
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  );
}
