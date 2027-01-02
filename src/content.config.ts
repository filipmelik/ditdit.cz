import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One YAML file per resource in src/data/resources/<category>/, e.g. app/lcwo.yaml.
 * The folder must match the category field. The file name (without .yaml) is the id,
 * used as the card's anchor (e.g. /materialy/aplikace/#lcwo), so it must be unique across folders.
 * Entries with draft: true are shown only in dev, never in the build.
 */
const resources = defineCollection({
  loader: glob({
    pattern: '**/*.yaml',
    base: './src/data/resources',
    generateId: ({ entry, data }) => {
      const parts = entry.split('/');
      const folder = parts.length > 1 ? parts[0] : '';
      if (folder !== data.category) {
        throw new Error(`src/data/resources/${entry}: category "${String(data.category)}" must live in folder "${String(data.category)}/"`);
      }
      return parts.at(-1)!.replace(/\.yaml$/, '');
    },
  }),
  schema: z.object({
    name: z.string(),
    url: z.url(),
    category: z.enum(['app', 'hardware', 'book', 'community', 'course', 'media', 'link']),
    platforms: z.array(z.enum(['web', 'ios', 'android', 'windows', 'macos', 'linux', 'device', 'print', 'pdf', 'ebook'])).default([]),
    // Courses only: where it takes place, free text (e.g. "online přes Zoom", "v sídle ČRK, Praha").
    venue: z.string().optional(),
    // free | paid | freemium | unknown, or any text shown as is (e.g. "500 Kč za kurz").
    price: z.union([z.enum(['free', 'paid', 'freemium', 'unknown']), z.string().min(1)]).default('unknown'),
    priceNote: z.string().optional(),
    languages: z.array(z.string()).default([]),
    methods: z.array(z.string()).default([]),
    // What an app can train; drives the filter on /materialy/aplikace/. Labels in src/scripts/resources.ts.
    features: z.array(z.enum(['characters', 'words', 'callsigns', 'sending', 'external-key', 'qso', 'online', 'game'])).default([]),
    accessibility: z.object({
      status: z.enum(['yes', 'partial', 'no', 'unknown']),
      note: z.string().optional(),
    }).default({ status: 'unknown' }),
    // Thumbnail in public/images/covers/<file>.{avif,jpg}: a book cover (about 200 px wide)
    // or, for hardware, a product photo (longer side 320 px, shown in a square tile).
    cover: z.object({ file: z.string(), width: z.number(), height: z.number() }).optional(),
    summary: z.string(),
    goodFor: z.string().optional(),
    lessGoodFor: z.string().optional(),
    warnings: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    pick: z.boolean().default(false),
    // Lower comes first (after picks); ties are sorted by name.
    order: z.number().default(100),
    notes: z.array(z.object({
      author: z.string(),
      date: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
      level: z.string().optional(),
      text: z.string(),
    })).default([]),
    lastChecked: z.coerce.date(),
    draft: z.boolean().default(false),
  }).superRefine((d, ctx) => {
    if (d.venue && d.category !== 'course') {
      ctx.addIssue({ code: 'custom', path: ['venue'], message: 'venue is only for courses (category: course)' });
    }
    if (d.category === 'course' && d.platforms.length > 0) {
      ctx.addIssue({ code: 'custom', path: ['platforms'], message: 'courses use venue instead of platforms' });
    }
  }),
});

/**
 * Success stories: one YAML file per operator in src/data/stories/.
 * Each card links to that operator's article (a path on this site or a full URL).
 */
const stories = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/data/stories' }),
  schema: z.object({
    callsign: z.string().regex(/^[A-Z0-9/]+$/, 'callsign in capitals'),
    name: z.string().optional(),
    // Defaults to https://www.qrz.com/db/<callsign>.
    qrz: z.url().optional(),
    article: z.string(),
    // Day the story went live, YYYY-MM-DD; orders the RSS feed. Required unless draft.
    published: z.coerce.date().optional(),
    // Photo in public/images/stories/<file>.{avif,jpg}, square, about 240 px.
    photo: z.object({ file: z.string(), width: z.number(), height: z.number() }).optional(),
    teaser: z.string().optional(),
    // One short line for the homepage teaser; falls back to teaser.
    hook: z.string().optional(),
    // How they learned: in a course, on their own, or both; course names the course (e.g. "ČRK").
    learned: z.enum(['course', 'self', 'both']).optional(),
    course: z.string().optional(),
    firstQso: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM').optional(),
    // Lower comes first; ties are sorted by callsign.
    order: z.number().default(100),
    // false: only on /pribehy/, not in the homepage teaser (which shows the first three).
    homepage: z.boolean().default(true),
    draft: z.boolean().default(false),
  }).refine((d) => d.draft || d.published, { path: ['published'], message: 'published (YYYY-MM-DD) is required once the story is not a draft' }),
});

export const collections = { resources, stories };
