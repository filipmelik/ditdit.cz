// Renders the press kit PNGs (logos, icons, cover and social images) and the site's
// own /og.png with headless Chromium, in the brand fonts and colours.
// Run in the check container, which has Chromium:
//   podman compose run --rm check node scripts/press-kit/render.mjs
// The SVG logos come from scripts/press-kit/logo.py; run that first if they changed.
import { readFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer';

const ROOT = process.cwd();
const OUT = join(ROOT, 'public/press-kit');
const fontDir = join(ROOT, 'node_modules/@fontsource/atkinson-hyperlegible-next/files');
const font = (weight, subset) =>
  readFileSync(join(fontDir, `atkinson-hyperlegible-next-${subset}-${weight}-normal.woff2`)).toString('base64');
const svg = (path) => `data:image/svg+xml;base64,${readFileSync(join(OUT, path)).toString('base64')}`;

// Colours from src/styles/tokens.css.
const themes = {
  light: { bg: '#f7f2e7', text: '#1d1a16', muted: '#5c5446', accent: '#a87a1e' },
  dark: { bg: '#1b1813', text: '#efe6d2', muted: '#b9ad94', accent: '#d9a845' },
};
const TITLE = 'Průvodce světem CW<br>pro telegrafisty – začátečníky';
const SUBTITLE = 'Metody, aplikace, literatura a příběhy';

const fontFaces = ['400', '700'].flatMap((w) => ['latin', 'latin-ext'].map((s) => `
  @font-face { font-family: A; font-weight: ${w}; src: url(data:font/woff2;base64,${font(w, s)}) format('woff2'); }`)).join('');

function page(theme, body, css = '') {
  const t = themes[theme];
  return `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><style>${fontFaces}
    * { margin: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; }
    body { background: ${t.bg}; color: ${t.text}; font-family: A, sans-serif; overflow: hidden; }
    .muted { color: ${t.muted}; }
    .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 24px; background: ${t.accent}; }
    ${css}</style></head><body>${body}</body></html>`;
}

// Cover image for link previews (Open Graph, X, Messenger…), the layout of the original og.png.
const cover = (theme) => page(theme, `
  <img class="logo" src="${svg(`logo/ditdit-logo-${theme}.svg`)}" alt="">
  <h1>${TITLE}</h1>
  <p class="muted">${SUBTITLE}</p>
  <div class="bar"></div>`, `
  body { padding: 0 80px; }
  .logo { position: absolute; left: 64px; top: 92px; height: 156px; }
  h1 { position: absolute; left: 80px; top: 312px; font-size: 64px; line-height: 1.3; font-weight: 700; }
  p { position: absolute; left: 80px; top: 512px; font-size: 32px; }`);

// Logo with the tagline, centred: square posts and profile headers.
const centred = (theme, { logo, title, sub, gap }) => page(theme, `
  <main>
    <img src="${svg(`logo/ditdit-logo-${theme}.svg`)}" alt="">
    <h1>${TITLE}</h1>
    <p class="muted">${SUBTITLE}</p>
  </main>
  <div class="bar"></div>`, `
  main { height: calc(100% - 24px); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 6%; }
  img { width: ${logo}; }
  h1 { margin-top: ${gap}; font-size: ${title}; line-height: 1.3; font-weight: 700; }
  p { margin-top: .9em; font-size: ${sub}; }`);

// A transparent page holding one SVG, for PNG exports of the logos and icons.
const image = (path) => `<!DOCTYPE html><html><head><style>*{margin:0} html,body{background:transparent;overflow:hidden}
  img{display:block;width:100vw;height:100vh}</style></head><body><img src="${svg(path)}" alt=""></body></html>`;

const browser = await puppeteer.launch({
  executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const tab = await browser.newPage();

async function shot(html, file, width, height, transparent = false) {
  await tab.setViewport({ width, height, deviceScaleFactor: 1 });
  await tab.setContent(html, { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  mkdirSync(join(OUT, file, '..'), { recursive: true });
  await tab.screenshot({ path: join(OUT, file), omitBackground: transparent });
  console.log(`${file} ${width}×${height}`);
}

for (const theme of ['light', 'dark']) {
  await shot(cover(theme), `cover/ditdit-og-${theme}.png`, 1200, 630);
  await shot(centred(theme, { logo: '64%', title: '56px', sub: '32px', gap: '96px' }), `social/ditdit-square-${theme}.png`, 1080, 1080);
  await shot(centred(theme, { logo: '34%', title: '44px', sub: '28px', gap: '44px' }), `social/ditdit-header-${theme}.png`, 1500, 500);
  await shot(centred(theme, { logo: '34%', title: '46px', sub: '28px', gap: '48px' }), `social/ditdit-facebook-cover-${theme}.png`, 1640, 624);
}
for (const name of ['light', 'dark', 'black', 'white']) {
  await shot(image(`logo/ditdit-logo-${name}.svg`), `logo/ditdit-logo-${name}.png`, 2324, 512, true);
}
for (const name of ['icon-light', 'icon-dark', 'avatar-light', 'avatar-dark', 'dots-light', 'dots-dark']) {
  await shot(image(`icon/ditdit-${name}.svg`), `icon/ditdit-${name}.png`, 1024, 1024, true);
}
await browser.close();

// The site's own link preview is the light cover.
copyFileSync(join(OUT, 'cover/ditdit-og-light.png'), join(ROOT, 'public/og.png'));
console.log('public/og.png updated');
