#!/usr/bin/env node
// Repeatable sync for the public Drive photo gallery.
//
// Reads the folder URL from data/gallery/config.json, lists the folder via the
// Google Drive API (files.list, paginated), and writes data/gallery/manifest.json.
//
// Usage:
//   GOOGLE_DRIVE_API_KEY=... node scripts/sync-gallery.mjs
//   npm run sync:gallery          # reads GOOGLE_DRIVE_API_KEY from env or .env.local
//
// The API key is a server-side secret and is never written to the manifest or
// to the client bundle.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'data', 'gallery', 'config.json');
const MANIFEST_PATH = path.join(ROOT, 'data', 'gallery', 'manifest.json');

const DRIVE_FILES_ENDPOINT = 'https://www.googleapis.com/drive/v3/files';
const PAGE_SIZE = 100;
const MAX_PAGES = 50;
const IMAGE_MIME = /^image\//;
const VIDEO_MIME = /^video\//;
const FILE_ID_RE = /^[A-Za-z0-9_-]{20,}$/;

function extractFolderId(url) {
  const match = String(url).match(/\/folders\/([A-Za-z0-9_-]{20,})/);
  if (match && FILE_ID_RE.test(match[1])) return match[1];
  return FILE_ID_RE.test(url.trim()) ? url.trim() : null;
}

// Minimal .env.local loader so the key can live in the repo's ignored env file.
function readEnvFile(fileName) {
  const filePath = path.join(ROOT, fileName);
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

function resolveApiKey() {
  if (process.env.GOOGLE_DRIVE_API_KEY) return process.env.GOOGLE_DRIVE_API_KEY;
  const local = { ...readEnvFile('.env'), ...readEnvFile('.env.local') };
  return local.GOOGLE_DRIVE_API_KEY || null;
}

async function requestJson(url) {
  const response = await fetch(url);
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`Drive API returned non-JSON (HTTP ${response.status}): ${text.slice(0, 300)}`);
  }
  if (!response.ok) {
    const reason = body?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Drive API error: ${reason}`);
  }
  return body;
}

function normalizeDimensions(item) {
  const meta = item.imageMediaMetadata || item.videoMediaMetadata;
  if (meta && typeof meta.width === 'number' && typeof meta.height === 'number' && meta.width > 0) {
    return { width: 400, height: Math.max(1, Math.round((400 * meta.height) / meta.width)) };
  }
  return { width: 400, height: item.mimeType && VIDEO_MIME.test(item.mimeType) ? 225 : 400 };
}

async function listFolder(folderId, apiKey) {
  const fields = [
    'nextPageToken',
    'files(id,name,mimeType,createdTime,size,resourceKey',
    'imageMediaMetadata(width,height)',
    'videoMediaMetadata(width,height))',
  ].join(',');

  const query = `'${folderId}' in parents and trashed = false`;
  const items = [];
  let pageToken = null;
  let page = 0;

  do {
    const url = new URL(DRIVE_FILES_ENDPOINT);
    url.searchParams.set('q', query);
    url.searchParams.set('fields', fields);
    url.searchParams.set('pageSize', String(PAGE_SIZE));
    url.searchParams.set('supportsAllDrives', 'true');
    url.searchParams.set('includeItemsFromAllDrives', 'true');
    url.searchParams.set('key', apiKey);
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const body = await requestJson(url.toString());
    for (const file of body.files || []) {
      if (!file.id || !file.mimeType) continue;
      if (!IMAGE_MIME.test(file.mimeType) && !VIDEO_MIME.test(file.mimeType)) continue;
      const { width, height } = normalizeDimensions(file);
      items.push({
        id: file.id,
        name: file.name || file.id,
        mimeType: file.mimeType,
        width,
        height,
        createdAt: Number(file.createdTime) || Date.parse(file.createdTime || 0) || 0,
        size: Number(file.size) || 0,
        resourceKey: file.resourceKey || null,
      });
    }

    pageToken = body.nextPageToken || null;
    page += 1;
    if (page > MAX_PAGES) {
      throw new Error(`Folder listing exceeded ${MAX_PAGES} pages; aborting to avoid a runaway sync.`);
    }
  } while (pageToken);

  return items;
}

async function fetchFolderName(folderId, apiKey) {
  const url = new URL(`${DRIVE_FILES_ENDPOINT}/${folderId}`);
  url.searchParams.set('fields', 'name');
  url.searchParams.set('supportsAllDrives', 'true');
  url.searchParams.set('key', apiKey);
  try {
    const body = await requestJson(url.toString());
    return body.name || null;
  } catch {
    return null;
  }
}

async function main() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`Missing gallery config at ${CONFIG_PATH}.`);
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const folderId = extractFolderId(config.folderUrl);
  if (!folderId) {
    console.error(`Could not extract a folder id from "${config.folderUrl}".`);
    process.exit(1);
  }

  const apiKey = resolveApiKey();
  if (!apiKey) {
    console.error(
      [
        'No GOOGLE_DRIVE_API_KEY found.',
        '',
        'Set it one of these ways:',
        '  1. export GOOGLE_DRIVE_API_KEY=... then run `node scripts/sync-gallery.mjs`',
        '  2. add GOOGLE_DRIVE_API_KEY=... to .env.local and run `npm run sync:gallery`',
        '',
        'The gallery will keep serving the committed seed manifest until a sync succeeds.',
      ].join('\n'),
    );
    process.exit(1);
  }

  console.log(`Listing Drive folder ${folderId} ...`);
  const items = await listFolder(folderId, apiKey);
  if (items.length === 0) {
    throw new Error('No media found. Check folder access; the existing manifest was preserved.');
  }
  const folderName = (await fetchFolderName(folderId, apiKey)) || config.folderName || 'Photo Gallery';

  const manifest = {
    folderId,
    folderName,
    syncedAt: new Date().toISOString(),
    source: 'drive',
    items,
  };

  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  const images = items.filter((item) => IMAGE_MIME.test(item.mimeType)).length;
  const videos = items.filter((item) => VIDEO_MIME.test(item.mimeType)).length;
  console.log(`Wrote ${MANIFEST_PATH}`);
  console.log(`  ${items.length} media items (${images} images, ${videos} videos) from "${folderName}".`);
}

main().catch((error) => {
  console.error(`\nSync failed: ${error.message}`);
  process.exit(1);
});
