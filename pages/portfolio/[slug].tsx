import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import BlogNav from '../../components/blog-nav';
import { getProjectPages } from '../../lib/project-pages';

interface ProjectProps {
  project: ReturnType<typeof getProjectPages>[number];
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: getProjectPages().map(({ slug }) => ({ params: { slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<ProjectProps> = async ({ params }) => {
  const project = getProjectPages().find(({ slug }) => slug === params?.slug);
  return project ? { props: { project } } : { notFound: true };
};

export default function ProjectPage({ project }: ProjectProps) {
  return (
    <div className="new-portfolio">
      <Head><title>{`${project.title} | Portfolio`}</title></Head>
      <BlogNav />
      <main>
        <header className="new-article-heading"><h1>{project.title}</h1></header>
        <div className="blog-content"><ReactMarkdown>{project.content}</ReactMarkdown></div>
        <footer className="new-footer"><Link href="/portfolio/">All projects</Link></footer>
      </main>
    </div>
  );
}
