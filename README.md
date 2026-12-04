# Personal Portfolio Website

A personal portfolio site built with Next.js, TypeScript, and Tailwind CSS.

The portfolio homepage (`/`) and Old look (`/old-look/`) share the content in `pages/markdown`. The homepage also lists updates from the blog and friends from `pages/markdown/friends.md`.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Content Management](#content-management)
- [Blog Authoring](#blog-authoring)
- [Build and Deployment](#build-and-deployment)
- [Live URLs](#live-urls)
- [Troubleshooting](#troubleshooting)

## Tech Stack

- Next.js 15 (Pages Router)
- React 18
- TypeScript
- Tailwind CSS
- `gray-matter` for markdown frontmatter parsing

## Prerequisites

- Node.js 22
- npm (comes with Node.js)

Check installed versions:

```bash
node -v
npm -v
```

## Getting Started

1. Clone the repository:

```bash
git clone <your-repo-url>
cd personal-nurrizky
```

2. Install dependencies:

```bash
npm install
```

3. Run the development server:

```bash
npm run dev
```

4. Open the app in your browser:

```text
http://localhost:3000
```

## Environment Variables

This project supports an optional font setting:

```env
NEXT_PUBLIC_USE_V2_FONT=false
```

Setup:

1. Copy `.env.example` to `.env.local`
2. Set `NEXT_PUBLIC_USE_V2_FONT=true` to enable Andre-style typography (Kaisei Opti for headings/brand + system sans for body)
3. Restart the dev server after changes

The connected Vercel project uses the Next.js production build. A merge into its production branch (`main`) triggers the Vercel Git integration. The GitHub Pages workflow runs the static export separately.

## Available Scripts

- `npm run dev`: Starts local development server
- `npm run build`: Creates production build
- `npm run start`: Runs production server after build
- `npm run export`: Exports static site to `out/`
- `npm run deploy`: Builds, exports, and deploys static files to GitHub Pages using `gh-pages`

## Project Structure

```text
.
├── components/            # Reusable UI components (navigation, close button, blog nav)
├── hooks/                 # Link/menu data hooks
├── lib/                   # Shared data utilities (including blog markdown parser)
├── pages/
│   ├── index.tsx          # Main portfolio page
│   ├── blog/              # Blog pages (/blog, /blog/[post], /blog/tags)
│   ├── api/hello.ts       # Example API route
│   └── markdown/          # Content source files (frontmatter-driven)
│       └── blog/          # One markdown file per blog post
├── public/                # Static assets (images, favicon)
├── styles/                # Global styles
├── next.config.js         # Next.js config (strict mode, trailing slash)
├── tailwind.config.js     # Tailwind config
└── package.json           # Scripts and dependencies
```

## Content Management

Most portfolio content is loaded from markdown files using frontmatter:

- `pages/markdown/hero.md`
- `pages/markdown/intro.md`
- `pages/markdown/work.md`
- `pages/markdown/project.md`
- `pages/markdown/stack.md`

Data is parsed in `getStaticProps` inside `pages/index.tsx` and rendered at build time.

When editing content:

- Keep frontmatter keys consistent with existing schema
- Keep list field types intact (for example `highlights`, `tags_project`, `perlevel_stack`)
- Ensure image file names referenced in markdown exist in `public/`

## Blog Authoring

Blog posts are stored as one file per post in `pages/markdown/blog/`.

Filename standard in this repository:

- `YYYY-MM-DD-title-kebab.md`
- Example: `2026-03-13-quiet-systems-loud-lessons.md`

Frontmatter contract:

```md
---
title: Reflection on 2025
date: 2025-12-31
tags:
  - reflection
  - culture
excerpt: Short summary shown on /blog list.
cover_image: /blog/reflection-2025.jpg
cover_image_alt: Foggy house in the hills
---

Full markdown content here...
```

Rules:

- `date` and `excerpt` are required for regular posts. `title` and `tags` can be omitted.
- The `legacy_slug` field keeps an existing blog URL available after renaming a file.
- Set `status: Draft` to omit a post or Special from listings and public routes.
- `pages/markdown/blog/kasak-kusuk-markdown/` holds the Blogger archive. Entries with `status: Published` appear in the timeline. Archive entries share the `kasak-kusuk` label, and `source_url` links back to the original when supplied.
- `date` must use `YYYY-MM-DD`
- Tags are case-insensitive for routes and normalized to kebab-case URLs
- Post order on `/blog` is newest-first by `date` (not by filename)
- Optional `cover_image` can be local (`/blog/<file>`) or external URL
- Optional `permalink` sets a unique, single-segment URL such as `/bookshelf/`. All post listings use that URL.
- Set `pinned: true` to feature a post under **Specials** on the homepage and Blog. Use `pinned_label` to give the featured link a shorter label.
- Files in `pages/markdown/specials/` appear under **Specials** and define a `label`, `permalink`, and `layout`. Use `layout: article` with normal post metadata to include the page in the Blog archive or `layout: profile` for a standalone profile.

Image guidance:

- Put local blog images in `public/blog/`
- Reference them in markdown frontmatter as `/blog/<filename>`
- Example: `cover_image: /blog/reflection-2025.jpg`

## Photo Gallery

The `/gallery/` route is a public, photo-first masonry gallery backed by a shared Google Drive folder. It is read-only (no editor), responsive, keyboard-accessible, and static-export friendly.

How it works:

- The source folder is configured in `data/gallery/config.json` (`folderUrl`).
- `data/gallery/manifest.json` is a committed manifest listing the folder's media (`id`, `name`, `mimeType`, normalized preview `width`/`height`, `createdAt`, `size`). It is seeded from the public folder so the site builds with no credentials.
- `lib/gallery.ts` reads the manifest and derives resized imagery. Images use Google's thumbnail proxy (`https://lh3.googleusercontent.com/d/{id}=w{width}`); videos use Drive's thumbnail plus a preview iframe.
- `scripts/sync-gallery.mjs` refreshes the manifest by calling the Drive API `files.list` (paginated) with a `GOOGLE_DRIVE_API_KEY`.

Privacy notes:

- Original files (which may carry GPS EXIF) are never linked or downloadable — only resized variants are exposed (`=w400` tiles, `=w1600` lightbox).
- The gallery page emits `noindex, nofollow`.

Refresh the listing after adding or removing photos in the Drive folder:

```bash
GOOGLE_DRIVE_API_KEY=... npm run sync:gallery
```

Then commit the updated `data/gallery/manifest.json` and rebuild.

Limitations:

- `GOOGLE_DRIVE_API_KEY` stays server-side and is only needed to sync; without it the gallery keeps serving the last committed manifest.
- Items shared with a per-file resource key are handled via an optional `resourceKey` field in the manifest (appended to thumbnail/preview URLs).
- Videos play through Drive's preview iframe; availability depends on the file's sharing settings and format support.

## Build and Deployment

### Production build (local check)

```bash
npm run build
npm run start
```

### Static export

```bash
npm run export
```

Generated output is in `out/`.

### GitHub Pages deployment

```bash
npm run deploy
```

Notes:

- This uses the `gh-pages` package to publish `out/`
- `homepage` in `package.json` should match your GitHub Pages URL
- `trailingSlash: true` in `next.config.js` is already set for static hosting compatibility

## Live URLs

Primary production URL:

- https://nurrizkyimani.netlify.app

Mirror deployments:

- https://nurrizkyimani.vercel.com
- https://nurrizkyimani.github.io

## Troubleshooting

- `node: command not found`
  - Install Node.js first, then rerun `npm install`

- Build succeeds but images do not show
  - Verify file names in markdown match files under `public/`

- Changes in markdown are not reflected
  - Restart the dev server to clear stale state

- Deployment path issues on GitHub Pages
  - Re-check `homepage` in `package.json` and repository Pages settings
