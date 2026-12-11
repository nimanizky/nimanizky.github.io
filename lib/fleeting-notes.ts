import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { formatBlogDate } from './blog-client';

const FLEETING_NOTES_PATH = path.join(process.cwd(), 'pages/markdown/fleeting-notes.md');
const FENCE_RE = /^(```|~~~)/;
const DELIMITER_RE = /^==[ \t]*$/;
const META_LINE_RE = /^(date|title|tags)\s*:\s*(.*)$/i;
const ISO_DATE_RE = /^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}:\d{2})(?::\d{2})?)?$/;

export interface FleetingNote {
  id: string;
  date: string | null;
  displayDate: string | null;
  title: string | null;
  tags: string[];
  content: string;
  dateValue: number | null;
  order: number;
}

export interface FleetingNotesPageData {
  title: string;
  description: string;
  notes: FleetingNote[];
}

function splitNoteBlocks(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: string[] = [];
  let current: string[] = [];
  let activeFence: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    const fenceMatch = trimmed.match(FENCE_RE);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!activeFence) {
        activeFence = marker;
      } else if (activeFence === marker) {
        activeFence = null;
      }
      current.push(line);
      continue;
    }

    if (!activeFence && DELIMITER_RE.test(line)) {
      const block = current.join('\n').trim();
      if (block) blocks.push(block);
      current = [];
      continue;
    }

    current.push(line);
  }

  const trailing = current.join('\n').trim();
  if (trailing) blocks.push(trailing);

  return blocks;
}

function parseNoteDate(rawDate: string): {
  date: string;
  displayDate: string;
  dateValue: number | null;
} {
  const cleaned = rawDate.trim();
  const isoMatch = cleaned.match(ISO_DATE_RE);

  if (isoMatch) {
    const [, datePart, timePart] = isoMatch;
    const timestamp = Date.parse(`${datePart}T${timePart ?? '00:00'}:00Z`);
    if (!Number.isNaN(timestamp)) {
      const formatted = formatBlogDate(datePart);
      return {
        date: datePart,
        displayDate: timePart ? `${formatted} · ${timePart}` : formatted,
        dateValue: timestamp,
      };
    }
  }

  const parsedMs = Date.parse(cleaned);
  return {
    date: cleaned,
    displayDate: cleaned,
    dateValue: Number.isNaN(parsedMs) ? null : parsedMs,
  };
}

function parseTagsValue(rawTags: string): string[] {
  const stripped = rawTags.trim().replace(/^\[/, '').replace(/\]$/, '');
  return stripped
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function parseNoteBlock(block: string, order: number): FleetingNote | null {
  const lines = block.split(/\r?\n/);
  let index = 0;
  let rawDate: string | null = null;
  let title: string | null = null;
  let tags: string[] = [];

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      break;
    }

    const match = line.match(META_LINE_RE);
    if (!match) break;

    const key = match[1].toLowerCase();
    const value = match[2].trim();

    if (key === 'date' && value) rawDate = value;
    else if (key === 'title' && value) title = value;
    else if (key === 'tags' && value) tags = parseTagsValue(value);

    index += 1;
  }

  const content = lines.slice(index).join('\n').trim();
  if (!content && !title) return null;

  const parsedDate = rawDate ? parseNoteDate(rawDate) : null;
  const idPrefix = parsedDate && /^\d{4}-\d{2}-\d{2}$/.test(parsedDate.date)
    ? parsedDate.date
    : 'note';

  return {
    id: `${idPrefix}-${order + 1}`,
    date: parsedDate?.date ?? null,
    displayDate: parsedDate?.displayDate ?? null,
    title,
    tags,
    content,
    dateValue: parsedDate?.dateValue ?? null,
    order,
  };
}

export function getFleetingNotes(): FleetingNotesPageData {
  if (!fs.existsSync(FLEETING_NOTES_PATH)) {
    return {
      title: 'Fleeting Notes',
      description: 'Short, unpolished thoughts and fragments in one place.',
      notes: [],
    };
  }

  const raw = fs.readFileSync(FLEETING_NOTES_PATH, 'utf8');
  const hasFrontmatter = /^---\r?\n/.test(raw);
  const { data, content } = hasFrontmatter
    ? matter(raw)
    : { data: {} as Record<string, unknown>, content: raw };

  const title = typeof data.title === 'string' && data.title.trim()
    ? data.title.trim()
    : 'Fleeting Notes';
  const description = typeof data.description === 'string' && data.description.trim()
    ? data.description.trim()
    : 'Short, unpolished thoughts and fragments in one place.';

  const notes = splitNoteBlocks(content)
    .map((block, index) => parseNoteBlock(block, index))
    .filter((note): note is FleetingNote => note !== null)
    .sort((a, b) => {
      if (a.dateValue !== null && b.dateValue !== null && b.dateValue !== a.dateValue) {
        return b.dateValue - a.dateValue;
      }
      if (a.dateValue !== null && b.dateValue === null) return -1;
      if (a.dateValue === null && b.dateValue !== null) return 1;
      return a.order - b.order;
    });

  return { title, description, notes };
}
