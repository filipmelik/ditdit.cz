import { draftRoutes } from '../scripts/pages.mjs';

export const site = {
  name: 'ditdit.cz',
  url: 'https://ditdit.cz',
  lang: 'cs',
  locale: 'cs_CZ',
  description:
    'Rozcestník pro začínající telegrafisty: přehled metod učení morseovky, aplikací, klíčů, literatury a komunity. Píší ho mírně pokročilí telegrafisté, kteří nedávno sami začínali.',
  author: {
    name: 'Filip Melík',
    callsign: 'OK1GOD',
    email: 'ok1god@ok1god.cz',
    url: 'https://melik.cz/',
  },
  repo: 'https://github.com/filipmelik/ditdit.cz',
  related: [
    { name: 'hamotazky.cz', url: 'https://hamotazky.cz/', description: 'Testové otázky ke zkouškám radioamatérů' },
    { name: 'hamakademie.cz', url: 'https://hamakademie.cz/', description: 'Učebnice pro budoucí radioamatéry' },
  ],
} as const;

// "Novinka" strip under the homepage hero: only the newest item shows, and only
// for NEWS_DAYS after its date, so it never shows something stale.
export const NEWS_DAYS = 60;
export const news: { date: string; text: string; link: string; href: string }[] = [
  { date: '2026-12-29', text: 'Přidali jsme', link: 'příběh Petra OK1PTR', href: '/pribehy/ok1ptr/' },
  { date: '2026-12-28', text: 'Přidali jsme', link: 'příběh Ondry OK1TRL', href: '/pribehy/ok1trl/' },
  { date: '2026-12-26', text: 'Přidali jsme', link: 'příběh Honzy OK2FMA', href: '/pribehy/ok2fma/' },
  { date: '2026-12-20', text: 'Nová stránka', link: 'Nahrávky a videa', href: '/materialy/nahravky-a-videa/' },
  { date: '2026-12-19', text: 'Přidali jsme', link: 'příběh Jakuba OK4SU', href: '/pribehy/ok4su/' },
];

/** RSS feed of the stories (src/pages/pribehy/rss.xml.ts). */
export const storiesFeed = {
  href: '/pribehy/rss.xml',
  title: 'ditdit.cz – Příběhy telegrafistů',
  description: 'Radioamatéři popisují, jak se naučili telegrafii a jak proběhlo jejich první telegrafní spojení.',
};

/** Main navigation, in order. Also drives the home page and llms.txt. */
const allNav = [
  { href: '/zaciname/proc-telegrafie/', label: 'Proč telegrafie', description: 'Důvody, proč se telegrafii věnovat i dnes, i když už není pro radioamatéry povinná.' },
  { href: '/zaciname/jak-zacit/', label: 'Jak začít', description: 'Pár zásad, na kterých se shodne skoro každý, a jestli se učit v kurzu, sám, nebo s parťákem.' },
  { href: '/zaciname/kurzy/', label: 'Kurzy', description: 'Kurzy telegrafie: Český radioklub, CW Academy, Long Island CW Club a další.' },
  { href: '/zaciname/pro-samouky/', label: 'Pro samouky', description: 'Hrubý postup pro ty, kdo se učí sami: od znaků přes slova k dávání a prvnímu spojení.' },
  { href: '/materialy/aplikace/', label: 'Aplikace', description: 'Aplikace a webové nástroje pro učení a trénink morseovky.' },
  { href: '/materialy/nahravky-a-videa/', label: 'Nahrávky a videa', description: 'Nahrávky na trénink příjmu a videa ze skutečného telegrafního provozu.' },
  { href: '/materialy/literatura/', label: 'Literatura', description: 'Knihy a volně dostupné texty o telegrafii.' },
  { href: '/materialy/reference/', label: 'Reference', description: 'Morseova abeceda se zvukem: písmena, číslice, interpunkce a provozní znaky.' },
  { href: '/vybaveni/klice/', label: 'Klíče', description: 'Ruční klíč, pastička, bug a sideswiper: jak fungují a jaký klíč vybrat na začátek.' },
  { href: '/vybaveni/hardware/', label: 'Hardware', description: 'Konkrétní klíče, elektronické klíče, cvičné bzučáky a adaptéry pro připojení klíče k počítači nebo telefonu.' },
  { href: '/na-pasmu/provoz/', label: 'Provoz', description: 'Jak probíhá telegrafní spojení, první QSO a provozní zvyklosti.' },
  { href: '/na-pasmu/komunita/', label: 'Komunita', description: 'Kluby a místa, kde trénovat s ostatními, videa a užitečné nástroje.' },
  { href: '/pribehy/', label: 'Příběhy', description: 'Jak se telegrafii naučili jiní radioamatéři a jak proběhlo jejich první spojení.' },
  { href: '/o-webu/', label: 'O webu', description: 'Kdo web píše, jak vybírám zdroje, licence a kontakt.' },
] as const;

// Draft pages (draft: true in front matter) are left out of production builds, so hide them
// from the menu too. In dev they stay visible.
const drafts = draftRoutes();
export const nav = allNav.filter((item) => import.meta.env.DEV || !drafts.has(item.href));

/**
 * Menu groups. Their pages live under the group's URL (/vybaveni/klice/), so the
 * breadcrumbs follow the URL. Each group also has a small overview page of its own.
 */
const allGroups = [
  { href: '/zaciname/', label: 'Začínáme', description: 'Proč se telegrafii učit, jak začít, kurzy a cesta pro samouky.' },
  { href: '/materialy/', label: 'Materiály', description: 'Aplikace pro trénink, nahrávky a videa na poslech, knihy o telegrafii a Morseova abeceda se zvukem.' },
  { href: '/vybaveni/', label: 'Vybavení', description: 'Telegrafní klíče a další hardware.' },
  { href: '/na-pasmu/', label: 'Na pásmu', description: 'Telegrafní provoz a místa, kde trénovat s ostatními.' },
] as const;

type NavItem = (typeof nav)[number];
export type MenuGroup = (typeof allGroups)[number] & { items: NavItem[] };
export type MenuEntry = MenuGroup | NavItem;

/** Groups with their published pages; a group with no published page is left out. */
export const groups: MenuGroup[] = allGroups
  .map((g) => ({ ...g, items: nav.filter((n) => n.href.startsWith(g.href)) }))
  .filter((g) => g.items.length > 0);

/** Header menu: groups (opening a small list) and the top-level pages, in nav order. */
export const menu: MenuEntry[] = nav.flatMap((item): MenuEntry[] => {
  const group = groups.find((g) => item.href.startsWith(g.href));
  if (!group) return [item];
  return group.items[0] === item ? [group] : [];
});
