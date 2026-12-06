export const site = {
  name: 'ditdit.cz',
  url: 'https://ditdit.cz',
  lang: 'cs',
  locale: 'cs_CZ',
  description:
    'Rozcestník pro začínající telegrafisty: přehled metod učení morseovky, aplikací, klíčů, literatury a komunity. Píše začátečník pro začátečníky.',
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

/** Main navigation, in order. Also drives llms.txt. */
export const nav = [
  { href: '/zaciname/', label: 'Začínáme', description: 'Doporučená cesta pro úplné začátečníky: metoda, aplikace, každodenní trénink a první spojení.' },
  { href: '/metody/', label: 'Metody', description: 'Přehled metod učení telegrafie: Kochova metoda, Farnsworth, učení podle sluchu, mnemotechnické pomůcky a další.' },
  { href: '/aplikace/', label: 'Aplikace', description: 'Aplikace a webové nástroje pro učení a trénink morseovky.' },
  { href: '/hardware/', label: 'Hardware', description: 'Telegrafní klíče, pastičky, elektronické klíče a cvičné bzučáky.' },
  { href: '/kutilske-projekty/', label: 'Kutilské projekty', description: 'Adaptéry klíčů pro počítač a telefon, firmware s CW funkcemi pro ruční radiostanice.' },
  { href: '/literatura/', label: 'Literatura', description: 'Knihy a volně dostupné texty o telegrafii.' },
  { href: '/provoz/', label: 'Provoz', description: 'Jak probíhá telegrafní spojení, první QSO a provozní zvyklosti.' },
  { href: '/reference/', label: 'Reference', description: 'Morseova abeceda se zvukem, zkratky, Q-kódy a provozní znaky.' },
  { href: '/komunita/', label: 'Komunita', description: 'Kluby, kurzy a místa, kde trénovat s ostatními.' },
] as const;

/** Secondary links (footer). */
export const footerNav = [
  { href: '/slovnicek/', label: 'Slovníček', description: 'Vysvětlení pojmů jako WPM, QRS, iambický klíč a dalších.' },
  { href: '/caste-otazky/', label: 'Časté otázky', description: 'Odpovědi na nejčastější otázky začátečníků.' },
  { href: '/muj-pribeh/', label: 'Můj příběh', description: 'Jak se autor webu učí telegrafii.' },
  { href: '/o-webu/', label: 'O webu', description: 'Kdo web píše, jak vybíráme zdroje, licence a kontakt.' },
] as const;
