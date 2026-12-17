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

/** Main navigation, in order. Also drives the home page and llms.txt. */
const allNav = [
  { href: '/proc-telegrafie/', label: 'Proč telegrafie', description: 'Důvody, proč se telegrafii věnovat i dnes, i když už není pro radioamatéry povinná.' },
  { href: '/jak-zacit/', label: 'Jak začít', description: 'Pár zásad, na kterých se shodne skoro každý, a jestli se učit v kurzu, sám, nebo s parťákem.' },
  { href: '/kurzy/', label: 'Kurzy', description: 'Kurzy telegrafie: Český radioklub, CW Academy, Long Island CW Club a další.' },
  { href: '/pro-samouky/', label: 'Pro samouky', description: 'Hrubý postup pro ty, kdo se učí sami: od znaků přes slova k dávání a prvnímu spojení.' },
  { href: '/pribehy/', label: 'Příběhy', description: 'Jak se telegrafii naučili jiní radioamatéři a jak proběhlo jejich první spojení.' },
  { href: '/aplikace/', label: 'Aplikace', description: 'Aplikace a webové nástroje pro učení a trénink morseovky.' },
  { href: '/klice/', label: 'Klíče', description: 'Ruční klíč, pastička, bug a sideswiper: jak fungují a jaký klíč vybrat na začátek.' },
  { href: '/hardware/', label: 'Hardware', description: 'Konkrétní klíče, elektronické klíče, cvičné bzučáky a adaptéry pro připojení klíče k počítači nebo telefonu.' },
  { href: '/literatura/', label: 'Literatura', description: 'Knihy a volně dostupné texty o telegrafii.' },
  { href: '/provoz/', label: 'Provoz', description: 'Jak probíhá telegrafní spojení, první QSO a provozní zvyklosti.' },
  { href: '/reference/', label: 'Reference', description: 'Morseova abeceda se zvukem: písmena, číslice, interpunkce a provozní znaky.' },
  { href: '/komunita/', label: 'Komunita', description: 'Kluby a místa, kde trénovat s ostatními, videa a užitečné nástroje.' },
  { href: '/o-webu/', label: 'O webu', description: 'Kdo web píše, jak vybírám zdroje, licence a kontakt.' },
] as const;

// Draft pages (draft: true in front matter) are left out of production builds, so hide them
// from the menu too. In dev they stay visible.
const drafts = draftRoutes();
export const nav = allNav.filter((item) => import.meta.env.DEV || !drafts.has(item.href));
