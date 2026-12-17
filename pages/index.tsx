import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';
import ContactLinks from '../components/contact-links';
import SpecialLinks from '../components/special-links';
import ProjectList from '../components/project-list';
import { renderMarkdown } from '../lib/render-markdown';
import { getSpecialLinks } from '../lib/special';
import { getAllBlogPostSummaries } from '../lib/blog';
import {
  getFriends,
  getPortfolio,
  getRecentUpdates,
  type Friend,
  type Portfolio,
  type RecentUpdate,
} from '../lib/portfolio';

interface Writing {
  href: string;
  title: string;
  date: string;
}

interface RenderedUpdate extends Pick<RecentUpdate, 'date'> {
  html: string;
}

interface HomeProps extends Portfolio {
  updates: RenderedUpdate[];
  writings: Writing[];
  special: ReturnType<typeof getSpecialLinks>;
  friends: Friend[];
}

const INITIAL_UPDATES = 5;
const INITIAL_WRITINGS = 4;
const sections = [
  { id: 'updates', label: 'Updates' },
  { id: 'writings', label: 'Writings' },
  { id: 'works', label: 'Works' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
];

function RecentUpdateList({ updates }: { updates: RenderedUpdate[] }) {
  return (
    <ul className="new-news">
      {updates.map(({ date, html }, index) => (
        <li key={`${date}-${index}`}>
          <span className="new-news-date">{date}</span>
          <div className="new-news-body" dangerouslySetInnerHTML={{ __html: html }} />
        </li>
      ))}
    </ul>
  );
}

function WritingList({ writings }: { writings: Writing[] }) {
  return (
    <ul className="new-updates">
      {writings.map(({ href, title, date }) => (
        <li key={href}>
          <time dateTime={date}>{date.slice(5, 7)}/{date.slice(0, 4)}</time>
          <Link href={href}>{title || date}</Link>
        </li>
      ))}
    </ul>
  );
}

export default function Home({ experiences, projects, stacks, about, hero, updates, writings, friends, special }: HomeProps) {
  return (
    <div className="new-portfolio">
      <Head>
        <title>Nurrizky Imani</title>
        <meta name="description" content={hero.p1} />
      </Head>

      <header className="new-header">
        <SiteLogo />
        <nav aria-label="Sections">
          <ul className="new-section-links">
            <li><Link href="/">Home</Link></li>
            {sections.map(({ id, label }) => (
              <li key={id}><a href={`#${id}`}>{label}</a></li>
            ))}
            <li><Link href="/blog/">Blog</Link></li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="new-section" id="about" aria-labelledby="intro-title">
          <h1 className="new-intro-title" id="intro-title">Nurrizky Imani</h1>
          <div className="new-about">
            <div className="new-bio">
              <p>{hero.p1}</p>
              <p>{hero.p2}</p>
              {about.p_tag.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
            <div className="new-contact">
              <img src={hero.photo_url} alt="Nurrizky Imani" width={144} height={144} />
              <div className="new-contact-details">
                <p className="new-contact-hint">{about.contact_hint}</p>
                <ContactLinks contacts={about.contacts} />
              </div>
              <SpecialLinks links={special} />
            </div>
          </div>
        </section>

        {updates.length > 0 && (
          <section className="new-section" id="updates" aria-labelledby="new-updates-title">
            <h2 id="new-updates-title">Updates</h2>
            <RecentUpdateList updates={updates.slice(0, INITIAL_UPDATES)} />
            {updates.length > INITIAL_UPDATES && (
              <details className="new-more-updates">
                <summary>
                  <span className="show-more">Show more</span>
                  <span className="show-less">Show less</span>
                </summary>
                <RecentUpdateList updates={updates.slice(INITIAL_UPDATES)} />
              </details>
            )}
          </section>
        )}

        <section className="new-section" id="writings" aria-labelledby="new-writings-title">
          <h2 id="new-writings-title">Writings</h2>
          <WritingList writings={writings.slice(0, INITIAL_WRITINGS)} />
          {writings.length > INITIAL_WRITINGS && (
            <details className="new-more-updates">
              <summary>
                <span className="show-more">Show more</span>
                <span className="show-less">Show less</span>
              </summary>
              <WritingList writings={writings.slice(INITIAL_WRITINGS)} />
            </details>
          )}
        </section>

        <section className="new-section" id="works" aria-labelledby="new-works-title">
          <h2 id="new-works-title">Works</h2>
          <ol className="new-work-list">
            {experiences.map((experience) => (
              <li key={experience.id} className="new-work">
                <div className="new-work-heading">
                  <h3>{experience.company}</h3>
                  <p className="new-work-date">{experience.date}</p>
                </div>
                <p>{experience.title}</p>
                {experience.highlights.length > 0 && (
                  <ul className="new-work-highlights">
                    {experience.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="new-section" id="projects" aria-labelledby="new-projects-title">
          <h2 id="new-projects-title">Projects</h2>
          <ProjectList projects={projects} />
        </section>

        <section className="new-section" id="skills" aria-labelledby="new-skills-title">
          <h2 id="new-skills-title">Skills</h2>
          <dl className="new-skills">
            {stacks.map((stack) => (
              <div key={stack.title}>
                <dt>{stack.title}</dt>
                <dd>{stack.perlevel_stack.join(' · ')}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="new-section" id="friends" aria-labelledby="friends-title">
          <h2 id="friends-title">Friends of Internet</h2>
          <ul className="friends-grid">
            {friends.map(({ name, url, domain }) => (
              <li key={url}>
                <a href={url}>{name}</a>
                <span>{domain}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="new-footer">
        <Link href="/old-look/">Old look</Link>
      </footer>
    </div>
  );
}

export const getStaticProps: GetStaticProps<HomeProps> = async () => {
  // Keep the Markdown parser out of the homepage's browser bundle.
  const updates = getRecentUpdates().map(({ date, text }) => ({
    date,
    html: renderMarkdown(text),
  }));
  const posts = getAllBlogPostSummaries();
  return {
    props: {
      ...getPortfolio(),
      friends: getFriends(),
      updates,
      writings: posts.map(({ href, title, date }) => ({ href, title, date })),
      special: getSpecialLinks(posts),
    },
  };
};
