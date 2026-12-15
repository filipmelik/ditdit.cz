import { getCollection, type CollectionEntry } from 'astro:content';

export type Story = CollectionEntry<'stories'>;

/** Published stories; drafts only appear in dev. */
export async function getStories() {
  const all = await getCollection('stories', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || a.data.callsign.localeCompare(b.data.callsign));
}

export const learnedLabel = (s: Story) => {
  const { learned, course } = s.data;
  if (learned === 'self') return 'Samouk';
  if (learned === 'course') return course ? `Absolvent kurzu ${course}` : 'Absolvent kurzu';
  if (learned === 'both') return course ? `Kurz (${course}) i samostudium` : 'Kurz i samostudium';
  return undefined;
};

export const qrzUrl = (s: Story) => s.data.qrz ?? `https://www.qrz.com/db/${s.data.callsign}`;
