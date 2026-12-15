// Front matter of the Markdown/MDX pages in src/pages, read straight from disk so that
// both astro.config.mjs (sitemap, removing drafts) and the site (menu, llms.txt) can use it.
// Paths are relative to the project root, where `astro dev` and `astro build` run.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const PAGES_DIR = join(process.cwd(), 'src', 'pages');

/** @returns {{ route: string, draft: boolean, updated?: string }[]} */
export function pageMeta() {
  const files = readdirSync(PAGES_DIR, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.mdx?$/.test(f));
  return files.map((file) => {
    const text = readFileSync(join(PAGES_DIR, file), 'utf8');
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    const slug = relative('.', file).split(sep).join('/').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
    return {
      route: slug ? `/${slug}/` : '/',
      draft: /^draft:\s*true\s*$/m.test(fm),
      updated: fm.match(/^updated:\s*["']?(\d{4}-\d{2}-\d{2})/m)?.[1],
    };
  });
}

/** Routes of pages with `draft: true`. In production builds they are not published at all. */
export function draftRoutes() {
  return new Set(pageMeta().filter((p) => p.draft).map((p) => p.route));
}
