// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { rmSync, readdirSync, rmdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { pageMeta, draftRoutes } from './src/scripts/pages.mjs';

const drafts = draftRoutes();
const updated = new Map(pageMeta().map((p) => [p.route, p.updated]));

/**
 * Pages with `draft: true` are still rendered (Astro has no switch to skip a page),
 * so remove their output after the build. The menu, sitemap and llms.txt leave them out,
 * and the link check fails if a published page still links to one.
 */
const removeDrafts = {
  name: 'remove-drafts',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      for (const route of drafts) {
        const folder = join(root, route);
        rmSync(join(folder, 'index.html'), { force: true });
        // Keep the folder if published child pages live in it (e.g. /pribehy/ok1god/).
        try { if (readdirSync(folder).length === 0) rmdirSync(folder); } catch {}
        logger.info(`draft not published: ${route}`);
      }
    },
  },
};

// Old URLs from before the pages moved under their menu groups (December 2026).
// A redirect to a draft is skipped: its target is not published.
const redirects = Object.fromEntries(Object.entries({
  '/proc-telegrafie/': '/zaciname/proc-telegrafie/',
  '/jak-zacit/': '/zaciname/jak-zacit/',
  '/kurzy/': '/zaciname/kurzy/',
  '/pro-samouky/': '/zaciname/pro-samouky/',
  '/aplikace/': '/materialy/aplikace/',
  '/vybaveni/aplikace/': '/materialy/aplikace/',  // moved to Materiály
  '/klice/': '/vybaveni/klice/',
  '/hardware/': '/vybaveni/hardware/',
  '/literatura/': '/materialy/literatura/',
  '/reference/': '/materialy/reference/',
  '/provoz/': '/na-pasmu/provoz/',
  '/komunita/': '/na-pasmu/komunita/',
}).filter(([, to]) => !drafts.has(to)));

/**
 * Astro writes the redirect pages with a lowercase doctype, which html-validate
 * (doctype-style) rejects; the rest of the site uses <!DOCTYPE html>.
 */
const fixRedirectPages = {
  name: 'fix-redirect-pages',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const from of Object.keys(redirects)) {
        const file = join(root, from, 'index.html');
        writeFileSync(file, readFileSync(file, 'utf8').replace(/^<!doctype html>/i, '<!DOCTYPE html>'));
      }
    },
  },
};

export default defineConfig({
  site: 'https://ditdit.cz',
  trailingSlash: 'always',
  redirects,
  build: {
    format: 'directory',
    // One cacheable CSS file instead of inline <style> blocks.
    inlineStylesheets: 'never',
  },
  // Generates a Content-Security-Policy <meta> with hashes for every inline
  // script/style Astro emits (e.g. island hydration), so no 'unsafe-inline'.
  security: {
    csp: true,
  },
  markdown: {
    // No code blocks expected; Shiki would inject inline styles that break the CSP.
    syntaxHighlight: false,
  },
  integrations: [
    vue(),
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith('/404/') && !drafts.has(new URL(page).pathname),
      // Last change of a page, from `updated` in its front matter.
      serialize: (item) => {
        const date = updated.get(new URL(item.url).pathname);
        return date ? { ...item, lastmod: date } : item;
      },
    }),
    removeDrafts,
    fixRedirectPages,
  ],
  vite: {
    build: {
      // Keep scripts as external files (cacheable, CSP-friendly).
      assetsInlineLimit: 0,
    },
  },
});
