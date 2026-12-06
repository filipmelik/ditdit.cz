import type { APIRoute } from 'astro';
import { site, nav, footerNav } from '../data/site';

// llms.txt (https://llmstxt.org): a Markdown overview for language models.
export const GET: APIRoute = () => {
  const link = (i: { href: string; label: string; description: string }) =>
    `- [${i.label}](${site.url}${i.href}): ${i.description}`;
  const body = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `Web je v češtině. Autor: ${site.author.name}, ${site.author.callsign}. Texty pod licencí CC BY-SA 4.0.`,
    'Nejde o kurz, ale o rozcestník: popisy zdrojů jsou neutrální, osobní zkušenosti jsou vždy podepsané a datované.',
    '',
    '## Hlavní sekce',
    '',
    ...nav.map(link),
    '',
    '## Další',
    '',
    ...footerNav.map(link),
    ...site.related.map((r) => `- [${r.name}](${r.url}): ${r.description}`),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
