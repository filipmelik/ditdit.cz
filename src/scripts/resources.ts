import { getCollection, type CollectionEntry } from 'astro:content';

export type Resource = CollectionEntry<'resources'>;

/** Published resources of a category; drafts only appear in dev. */
type Category = Resource['data']['category'];

export async function getResources(category: Category | Category[]) {
  const wanted = Array.isArray(category) ? category : [category];
  const all = await getCollection('resources', ({ data }) =>
    wanted.includes(data.category) && (import.meta.env.DEV || !data.draft));
  return all.sort((a, b) =>
    Number(b.data.pick) - Number(a.data.pick) || a.data.name.localeCompare(b.data.name, 'cs'));
}

export const labels = {
  platform: { web: 'web', ios: 'iOS', android: 'Android', windows: 'Windows', macos: 'macOS', linux: 'Linux', device: 'zařízení', print: 'tištěná', pdf: 'PDF', ebook: 'e-kniha' },
  price: { free: 'zdarma', paid: 'placené', freemium: 'zdarma s placenými funkcemi', unknown: 'cena neověřena' },
  a11y: { yes: 'ano', partial: 'částečně', no: 'ne', unknown: 'neověřeno' },
} as const;
