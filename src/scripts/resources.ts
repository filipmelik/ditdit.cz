import { getCollection, type CollectionEntry } from 'astro:content';

export type Resource = CollectionEntry<'resources'>;

/** Published resources of a category; drafts only appear in dev. */
type Category = Resource['data']['category'];

export async function getResources(category: Category | Category[]) {
  const wanted = Array.isArray(category) ? category : [category];
  const all = await getCollection('resources', ({ data }) =>
    wanted.includes(data.category) && (import.meta.env.DEV || !data.draft));
  return all.sort((a, b) =>
    Number(b.data.pick) - Number(a.data.pick) || a.data.order - b.data.order || a.data.name.localeCompare(b.data.name, 'cs'));
}

/** Flag shown next to a language name (decorative; the name stays as text). */
export const languageFlags: Record<string, string> = {
  angličtina: '🇬🇧',
  čeština: '🇨🇿',
  slovenština: '🇸🇰',
  němčina: '🇩🇪',
  francouzština: '🇫🇷',
  italština: '🇮🇹',
  španělština: '🇪🇸',
  polština: '🇵🇱',
};

export const labels = {
  platform: { web: 'web', ios: 'iOS', android: 'Android', windows: 'Windows', macos: 'macOS', linux: 'Linux', device: 'zařízení', print: 'tištěná', pdf: 'PDF', ebook: 'e-kniha' },
  price: { free: 'zdarma', paid: 'placené', freemium: 'zdarma s placenými funkcemi', unknown: 'cena neověřena' },
  feature: {
    characters: 'učení znaků',
    words: 'příjem slov',
    callsigns: 'příjem volacích znaků',
    sending: 'trénink dávání',
    'external-key': 'připojení externího klíče',
    qso: 'simulace spojení',
    online: 'spojení s lidmi online',
    game: 'hra',
  },
  a11y: { yes: 'ano', partial: 'částečně', no: 'ne', unknown: 'neověřeno' },
} as const;

/** Czech label for a known price value; free text is shown as written. */
export const priceLabel = (price: string) =>
  (labels.price as Record<string, string>)[price] ?? price;
