import Link from 'next/link';

export default function SiteLogo() {
  return (
    <Link href="/" className="site-logo" aria-label="Nurrizky Imani — Home">
      <img src="/favicon.svg" alt="" width={32} height={32} />
    </Link>
  );
}
