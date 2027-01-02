import type { APIRoute } from 'astro';
import { site, storiesFeed } from '../../data/site';
import { getStories } from '../../scripts/stories';

// RSS feed of the stories, newest first. Title comes from the article, text from the card's teaser.
const pages = import.meta.glob<{ frontmatter: { title: string } }>('./*.mdx', { eager: true });

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (path: string) => new URL(path, site.url).href;

export const GET: APIRoute = async () => {
  const stories = (await getStories())
    .filter((s) => !s.data.draft)
    .sort((a, b) => b.data.published!.getTime() - a.data.published!.getTime());

  const items = stories.map(({ data: d }) => {
    const page = pages[d.article.replace(/^\/pribehy\/(.+)\/$/, './$1.mdx')];
    const title = page?.frontmatter.title ?? [d.name, d.callsign].filter(Boolean).join(' ');
    const url = esc(abs(d.article));
    return [
      '    <item>',
      `      <title>${esc(title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${d.published!.toUTCString()}</pubDate>`,
      ...(d.teaser ? [`      <description>${esc(d.teaser)}</description>`] : []),
      '    </item>',
    ].join('\n');
  });

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${esc(storiesFeed.title)}</title>`,
    `    <link>${abs('/pribehy/')}</link>`,
    `    <description>${esc(storiesFeed.description)}</description>`,
    `    <language>${site.lang}</language>`,
    `    <atom:link href="${abs(storiesFeed.href)}" rel="self" type="application/rss+xml" />`,
    ...(stories[0] ? [`    <lastBuildDate>${stories[0].data.published!.toUTCString()}</lastBuildDate>`] : []),
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
