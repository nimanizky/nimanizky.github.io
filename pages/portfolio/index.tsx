import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import BlogNav from '../../components/blog-nav';
import { getProjectPages } from '../../lib/project-pages';

interface PortfolioProps {
  projects: { slug: string; title: string }[];
}

export const getStaticProps: GetStaticProps<PortfolioProps> = async () => ({
  props: { projects: getProjectPages().map(({ slug, title }) => ({ slug, title })) },
});

export default function PortfolioPage({ projects }: PortfolioProps) {
  return (
    <div className="new-portfolio">
      <Head><title>Portfolio | Nurrizky Imani</title></Head>
      <BlogNav />
      <main>
        <header className="new-article-heading"><h1>Portfolio</h1></header>
        <ul className="blog-tag-links">
          {projects.map(({ slug, title }) => (
            <li key={slug}><Link href={`/portfolio/${slug}/`}>{title}</Link></li>
          ))}
        </ul>
      </main>
    </div>
  );
}
