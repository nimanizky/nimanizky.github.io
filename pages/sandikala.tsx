import Head from 'next/head';
import Link from 'next/link';
import SiteLogo from '../components/site-logo';
import styles from '../styles/sandikala.module.css';

const repository = 'https://github.com/nimanizky/sandilaka-rust';
const portfolio = 'https://nimanizky.com/';

export default function Sandikala() {
  return (
    <div className="new-portfolio">
      <Head>
        <title>Sandikala | Nurrizky Imani</title>
        <meta name="description" content="Sandikala is a composition project exploring gamelan and Western notation in the same score." />
      </Head>

      <header className="new-header">
        <SiteLogo href={portfolio} />
        <nav aria-label="Project navigation">
          <ul className="new-section-links">
            <li><Link href={`${portfolio}#projects`}>Projects</Link></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#development">Development</a></li>
            <li><a href={repository}>GitHub</a></li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="new-section" aria-labelledby="sandikala-title">
          <h1 id="sandikala-title" className="new-intro-title">Sandikala</h1>
          <p className={styles.lede}>A space to write music across notation traditions.</p>
          <p className={styles.intro}>
            Sandikala is a local-first desktop composition project exploring how gamelan numerical notation and Western staff notation can live together in one score. It is being developed for macOS and Windows.
          </p>
          <p className={styles.intro}>
            A project by Nurrizky Imani and <a href="https://music.berkeley.edu/people/dionysius-arya-nataraja">Dion Nataraja</a>, composer and music composition PhD student at UC Berkeley.
          </p>
          <figure className={styles.figure}>
            <img src="/sandikala/score-studio.png" alt="Sandikala score studio preview showing Saron, piano, and Gendèr parts together" width="1800" height="1000" decoding="async" />
            <figcaption>Score studio preview with Saron, piano, and Gendèr in a mixed ensemble.</figcaption>
          </figure>
        </section>

        <section className="new-section" id="features" aria-labelledby="features-title">
          <h2 id="features-title">What you can explore</h2>
          <dl className={styles.features}>
            <div><dt>Write across notations</dt><dd>Enter numerical gamelan notation and piano notes, with rests, durations, and register controls.</dd></div>
            <div><dt>Hear the score</dt><dd>Explore playback with instrument sounds and adjust each part using the mixer.</dd></div>
            <div><dt>Prepare and share</dt><dd>View the full score or individual parts and export a score as SVG, PDF, or HTML.</dd></div>
          </dl>
          <figure className={styles.figure}>
            <img src="/sandikala/score-page.png" alt="Preview of a printed mixed-ensemble score with numerical and staff notation" width="778" height="1100" loading="lazy" decoding="async" />
            <figcaption>A page from the mixed-ensemble score preview.</figcaption>
          </figure>
        </section>

        <section className="new-section" aria-labelledby="background-title">
          <h2 id="background-title">The story behind Sandikala</h2>
          <p>Sandikala began with a conversation about writing music for <a href="https://linktr.ee/sandikalaensemble">Sandikala Ensemble</a>, a contemporary gamelan ensemble based in Yogyakarta. We wanted to create a space for the notation, instruments, and sounds that are part of its music.</p>
          <p className={styles.status}>From there, we began developing Sandikala, a dedicated composition tool for creating and sharing scores. It is designed to grow with the music, instruments, and musicians it supports.</p>
        </section>

        <section className="new-section" id="development" aria-labelledby="development-title">
          <h2 id="development-title">A project in progress</h2>
          <p>Sandikala began with an exploration of gamelan notation in MuseScore. The current Rust-based prototype brings that exploration into a dedicated composition app.</p>
          <figure className={styles.figure}>
            <img src="/sandikala/musescore.jpg" alt="MuseScore proof of concept showing numeric gamelan notation and the numeric input toolbar" width="1600" height="999" loading="lazy" decoding="async" />
            <figcaption>The MuseScore proof of concept exploring multiline numerical notation and input.</figcaption>
          </figure>
          <p className={styles.status}>The score studio and playback are previews. Native workflows, notation details, and instrument sounds are still being reviewed and developed.</p>
          <p className={styles.status}><a href={repository}>Explore the Sandikala repository</a> · <a href="https://github.com/nimanizky/MuseScore">View the MuseScore proof of concept</a></p>
        </section>
      </main>
      <footer className="new-footer"><Link href={`${portfolio}#projects`}>All projects by Nurrizky Imani</Link></footer>
    </div>
  );
}
