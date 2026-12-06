// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ditdit.cz',
  trailingSlash: 'always',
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
      filter: (page) => !page.endsWith('/404/'),
    }),
  ],
  vite: {
    build: {
      // Keep scripts as external files (cacheable, CSP-friendly).
      assetsInlineLimit: 0,
    },
  },
});
