import fs from 'fs';
import path from 'path';

export function getProjectPages() {
  const markdown = fs.readFileSync(
    path.join(process.cwd(), 'pages/markdown/portfolio.md'), 'utf8',
  );
  const [preamble, ...sections] = markdown.split(/^<!-- project: ([a-z0-9]+(?:-[a-z0-9]+)*) -->[ \t]*\r?$/m);
  if (preamble.trim()) throw new Error('Start portfolio.md with a project marker.');

  const slugs = new Set<string>();
  const projects = [];
  for (let index = 0; index < sections.length; index += 2) {
    const slug = sections[index];
    const [heading, ...body] = sections[index + 1].trim().split(/\r?\n/);
    const title = heading.match(/^#\s+(.+)$/)?.[1].trim();
    if (!title || slugs.has(slug)) throw new Error(`Invalid portfolio section for "${slug}".`);
    slugs.add(slug);
    projects.push({ slug, title, content: body.join('\n').trim() });
  }

  return projects;
}
