import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One YAML file per resource in src/data/resources/.
 * The file name (without .yaml) is the id.
 * Entries with draft: true are shown only in dev, never in the build.
 */
const resources = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/data/resources' }),
  schema: z.object({
    name: z.string(),
    url: z.url(),
    category: z.enum(['app', 'hardware', 'diy', 'book', 'community', 'course', 'link']),
    platforms: z.array(z.enum(['web', 'ios', 'android', 'windows', 'macos', 'linux', 'device', 'print', 'pdf', 'ebook'])).default([]),
    price: z.enum(['free', 'paid', 'freemium', 'unknown']).default('unknown'),
    priceNote: z.string().optional(),
    languages: z.array(z.string()).default([]),
    methods: z.array(z.string()).default([]),
    accessibility: z.object({
      status: z.enum(['yes', 'partial', 'no', 'unknown']),
      note: z.string().optional(),
    }).default({ status: 'unknown' }),
    summary: z.string(),
    goodFor: z.string().optional(),
    lessGoodFor: z.string().optional(),
    warnings: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    pick: z.boolean().default(false),
    notes: z.array(z.object({
      author: z.string(),
      date: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
      level: z.string().optional(),
      text: z.string(),
    })).default([]),
    lastChecked: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { resources };
