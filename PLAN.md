# ditdit.cz — project plan

Czech (and Slovak-friendly) crossroads site for learning radiotelegraphy (CW).
Not a course: a curated, honest overview of methods, apps, hardware, literature
and links, written by a beginner for beginners.

Status: **phase 1 done** (skeleton, layout, tooling) — 2026-12-06. Open questions at the bottom.

---

## 1. Decisions so far

| Topic | Decision |
|---|---|
| Primary audience | Ham radio operators / aspiring operators (not scouts) |
| Voice | Personal, signed as Filip Melík, OK1GOD. Author's notes and endorsements plus signed notes from contributors. No blog. Existing CW-journey posts (melik.cz, guest posts on amaradio.cz) reused for "Můj příběh" and as notes |
| Tone | Friendly, tykání (informal "ty") across the whole site: pages, resource entries, notices, issue templates. Avoid wording that assumes a male reader where it reads naturally |
| Ratings | **Agreed**: no stars or scores. Signed, dated, contextual "experience notes" (see §4) |
| JavaScript | Progressive enhancement only: theme switch, Morse audio player/generator, list filters. Everything readable without JS |
| Search | **Agreed**: none. Shallow nav plus Ctrl+F; a filter on the app list only |
| Blog/news | No |
| Hosting | Own VPS (shihan): nginx in Docker, salt-managed config, shared Let's Encrypt SAN cert (`all-domains`) |
| Build | Fully containerised (docker-compose); nothing installed on the host |
| Analytics | None, so no cookies and no consent banner |
| Contact | ok1god@ok1god.cz + GitHub issues on repo `filipmelik/ditdit.cz` (templates: "suggest a resource", "broken link") |
| Monetisation | None, no affiliate links. Strip tracking parameters from all outbound links |
| Languages | Czech only at launch; structure ready for a later `/sk/` translation |
| Licence exam | Out of scope. Cross-link https://hamotazky.cz/ (exam questions) and https://hamakademie.cz/ (textbook, work in progress) from home page footer, "Jak začít", "O webu" |
| Advanced topics (HST, contests, QRQ) | Brief mention plus links (CWops/CW Academy, clubs), no deep content |
| Licences | **Agreed**: code MIT, texts CC BY-SA 4.0 |
| Visual identity | **Agreed**: "Mosaz a papír" (see §7, `mockups/index.html`) |
| SSG | **Agreed**: Astro + Vue islands |
| Deploy | Both: `rsync` from laptop (docker-compose service) and GitHub Actions on merge to `main` |

## 2. Information architecture

Flat: at most 2 levels.

```
/                      Úvod — what CW is, why, "start here"
/proc-telegrafie/      Why learn CW today (home page hero, main menu, cards)
/jak-zacit/            Core principles; course vs self-taught vs partner (short pros/cons); no curriculum
/kurzy/                Courses as resource cards (ČRK first, CW Academy, LICW, …)
/pro-samouky/          Rough self-taught path: letters → words → real traffic → sending → partner → first QSO
/pribehy/              Success stories: cards (photo from QRZ.com, callsign, name, course or self-taught, QRZ link) → each operator's article (/pribehy/<call>/)
/aplikace/             Apps: web, iOS, Android, desktop (filterable list)
/klice/                Key types overview: straight key, paddle, bug, sideswiper (cootie); which key for a beginner
/hardware/             Concrete products as cards: keys, keyers, practice oscillators, trainer devices,
                       key→PC/phone adapters, radio firmware mods with CW training features
/literatura/           Books & free texts
/provoz/               Operating practice: QSO structure, first QSO, RST,
                       etiquette, slow-speed practice on air
/reference/            Morse table with audio, prosigns, CW abbreviations, Q codes
/komunita/             ČRK (incl. its ad-hoc courses — "watch here" links), clubs,
                       CWops/CW Academy, FISTS, SKCC, online practice partners
/o-webu/               About, selection criteria, contact, licence, how to contribute
```

## 3. Tech stack

**Agreed: Astro, with the Vue integration** (see "SSG choice" below for the reasoning).

- Pages in Markdown/MDX; resources in YAML **content collections** with a schema
  (zod). A typo or missing field fails the build.
- **Rich content as components** inside MDX:
  - `<YouTube id="…" />`: a "lite" facade (thumbnail + button; the iframe loads
    `youtube-nocookie.com` only on click). Without that, no cookies and no YouTube JS.
  - `<Morse text="CQ" wpm="20" />`: pre-rendered audio file + accessible text.
  - `<Audio src="…" />`: a native `<audio controls>` wrapper with a caption/transcript.
- **Mini apps as islands**: Vue (or vanilla) components hydrated only where used
  (`client:visible`). All other pages ship zero framework JS. Vue SFCs from
  hamakademie can be ported directly.
- **docker-compose**, same pattern as hamakademie:
  - `install`: `npm ci`
  - `dev`: `astro dev --host` on `localhost:4321`, with polling for live reload
  - `build`: `astro build` → `./dist`
  - `check`: html-validate, pa11y-ci (axe), lychee link checker
  - `deploy`: rsync `./dist` to the VPS (SSH key mounted read-only)
- **CI** (GitHub Actions): on PR → build + checks; on merge to `main` → build + checks
  + rsync deploy (dedicated deploy key in repo secrets, `--delete`). Weekly
  scheduled lychee run opens an issue on broken links.
- **nginx** (salt): new `ditdit.cz` server blocks (80→443, www→apex), add `ditdit.cz` and
  `www.ditdit.cz` to the `all-domains` cert, plus:
  - cache headers: `immutable` for hashed `/_astro/*` assets, short cache for HTML
  - security headers: CSP without `unsafe-inline` scripts, `X-Content-Type-Options`,
    `Referrer-Policy`, `Permissions-Policy`
  - MIME types for `.md` / `.txt` (llms files) served as UTF-8
  - precompressed `.gz` (`gzip_static on`); brotli only if the nginx image supports it
- **Budget**: self-hosted subset fonts (Atkinson Hyperlegible Next + Mono, woff2);
  one CSS file; no JS on pages without tools; page weight under 50 kB excluding audio
  and fonts; Lighthouse 100.
- **Audio**: Morse samples pre-generated at build time (OGG + MP3) by a small script.

### SSG choice: why not Eleventy, Hugo or VitePress

| | Astro | VitePress | Hugo | Eleventy |
|---|---|---|---|---|
| JS shipped by default | none | Vue runtime + router on every page (SPA after load) | none | none |
| Mini apps | Vue/vanilla islands, per component | Vue components (whole site hydrates) | vanilla JS via built-in esbuild | vanilla / WebC islands |
| Reuse hamakademie Vue code | yes | yes | no | no |
| Validated data model | yes (content collections) | no | no | no |
| YouTube / audio | MDX components (simple to write) | plugins (already used) | shortcodes (YouTube built in) | shortcodes / plugins |
| Author familiarity | no | yes | yes | no |
| Main risk | Node dep churn (pin versions) | site behaves like an SPA, docs-site look | Go templates awkward for components | smaller component story |

Eleventy was my first suggestion because it is minimal. Now that mini apps and
Vue reuse are requirements, Astro fits better: VitePress-style components,
but with zero JS by default. Hugo is the fallback if minimal maintenance matters
more than component reuse.

## 4. Data model (one YAML entry per resource)

```yaml
- id: vband
  name: VBand
  url: https://…
  category: app            # app | hardware | diy | book | link | course
  platforms: [web]        # courses: venue: "online přes Zoom" instead
  price: free              # free | paid | freemium | unknown, or free text; + priceNote
  language: [en]
  methods: [practice-on-air, keyer]
  accessibility:           # screen-reader support: yes | partial | no | unknown
    status: unknown
    note: ""
  summary: "Krátký neutrální popis (1–2 věty)."
  good_for: "…"
  less_good_for: "…"
  notes:                   # personal, signed, dated experience notes
    - author: "Filip, <callsign>"
      date: 2026-11
      level: "beginner, ~10 WPM"
      text: "Co mi pomohlo / nepomohlo a proč."
  last_checked: 2026-12-06
```

From this one source we generate the HTML cards, JSON-LD, `llms.txt` / `llms-full.txt` and the sitemap.

**Rating policy**: no scores. A note always says *who*, *when*, *at what level*
and *what for*. Each entry has an objective "good for / less good for" section.
A visible "Vybráno autorem" (author's pick) marker is allowed, limited to a few items.

## 5. Accessibility

- Semantic landmarks, a skip link, a strict heading hierarchy, `lang="cs"` (and `lang="sk"` where used).
- Morse codes never only as glyphs: accessible text ("tečka čárka" / "di-dah").
- Native audio controls, all keyboard operable; JS tools usable by keyboard and screen reader (live regions).
- WCAG 2.2 AA contrast in both themes; `prefers-color-scheme`, `prefers-reduced-motion`.
- Accessibility status field for every app and device.
- Manual tests: VoiceOver (macOS, iOS) and NVDA.

## 6. SEO and LLM

- A unique title and description on every page, canonical URLs, Open Graph tags plus one default OG image.
- JSON-LD: WebSite, Person, BreadcrumbList, ItemList, SoftwareApplication, Book.
  (FAQPage and DefinedTermSet dropped together with the FAQ and glossary pages.)
- `sitemap.xml`, `robots.txt` (AI crawlers allowed), visible "Aktualizováno" dates.
- `/llms.txt` (llmstxt.org format), `/llms-full.txt`, plus a `.md` twin of each page.
- Czech slugs without diacritics.

## 7. Visual identity

- Mockups: `mockups/index.html` (3 directions × light/dark).
- **Concept**: wordmark "ditdit.cz" with two dots (· ·) used as a recurring motif
  (logo, dividers, favicon). Morse code is drawn as dot/dash shapes, with screen-reader
  text alongside.
- **Typography**: Atkinson Hyperlegible Next (designed for low-vision readers,
  has Czech diacritics, OFL licence) + Atkinson Hyperlegible Mono.
- **Agreed: 1. Mosaz a papír**: warm paper background, ink-black text, brass accent, serif (Georgia) for the main page heading; light + dark theme.

## 8. Licensing

- Code: **MIT**. Texts: **CC BY-SA 4.0**. Both stated in `LICENSE` files and the footer.
- Contributors agree that their notes are published under CC BY-SA 4.0 (stated in CONTRIBUTING and the issue template).
- Third-party logos, screenshots and book covers are not covered: use our own photos or none.

## 9. Seed content (from author)

- Apps tried: Morse-It (iOS), Morse Mania (iOS), morsle.fun, VBand, Vail
- Books: *The CW Way of Life* (amazon.de/dp/B0BXNBDJRS),
  *Zen and the Art of Radiotelegraphy* (amazon.de/dp/B0F24TBGKY),
  *The Art and Skill of Radio-Telegraphy* (free; print on demand, e.g. Lulu)
- Cross-links: https://hamotazky.cz/, https://hamakademie.cz/
- DIY: key adapters for phones and PCs
- **NR7Y CW firmware for Quansheng radios** (docs: https://briand.github.io/cw-firmware-docs).
  Firmware licence Apache 2.0; **docs CC BY-NC-SA 4.0**, so we link and write our own summary, no copying.
  - Builds: "Brass" = UV-K5 v3 / UV-K1 (based on F4HWN Fusion), "NR7Y" = original UV-K5 v1
    (based on egzumer). Repos: github.com/briand/uv-k1-k5v3-firmware-custom,
    github.com/briand/uv-k5-firmware-custom-cw
  - CW: hand key, bug, iambic A/B, Ultimatic; paddle via the 3.5 mm jack (resistor rework),
    a USB-C–TRS cable (v3/K1) or a CEC cable (v1); 10–45 WPM, adjustable sidetone, break-in, macros
  - Training: code practice oscillator (no TX) with on-screen decoding of what you key; on v3/K1
    also send/copy callsign drills, Farnsworth spacing and auto-adapting spacing. No Koch or random groups.
  - Accessibility: v1 has voice prompts and a "blind boot mode"; v3/K1 has no documented voice prompts
  - Caveats for the entry: wrong firmware or tool can brick the radio (back up calibration first);
    some "V3"-labelled units are actually v2 and unsupported; opening the radio voids the warranty;
    the rework disables external-mic PTT
  - Place it on `/hardware/` (comparison with dedicated trainers)
- Community: ČRK ad-hoc telegraphy courses, CWops / CW Academy
- Existing posts on the author's CW journey: swept and mapped in `docs/content-sources.md` (author owns the texts; reuse under CC BY-SA is fine)

The rest is to be researched; every researched entry is marked for author review before publishing.

## 10. Phases

1. Repo skeleton, docker-compose, Astro, base layout, a11y/SEO plumbing, CI checks
2. Visual identity: 2–3 mockups, then a pick, then design tokens
3. Data model + seed entries + listing pages
4. Text pages (methods, getting started, operating practice, reference)
5. Mini tools: Morse audio player/generator, list filters, theme switch
6. `llms.txt`, JSON-LD, sitemap, OG image
7. Accessibility audit (automated + VoiceOver/NVDA), performance audit
8. Deploy to the VPS

## 10a. Phase 1 notes

- Dev with Podman works: `podman compose …` runs the same `docker-compose.yml`.
- `node_modules` is installed on Alpine (musl); the Debian-based `check` image therefore
  serves `dist/` with `scripts/serve.mjs` instead of `astro preview`.
- Astro `security.csp` puts a hashed script/style CSP into each page's `<meta>`; nginx adds
  the rest (`deploy/nginx-ditdit.cz.conf`).
- The Vue runtime (~77 kB, ~30 kB gzipped) loads only on pages with an island (`/reference/`).
  If that is too heavy, small tools can be rewritten as vanilla JS later.
- Unfinished pages have `draft: true`: shown in dev, left out of production builds
  (output, menu, sitemap, llms.txt). Remove `draft` to publish a page.
- Checks pass: html-validate, pa11y-ci (axe + HTMLCS, WCAG 2 AA, light theme) on all 14 pages,
  lychee internal links. Text contrast is at least 5.2:1 (light) and 6.2:1 (dark).

## 11. Open questions
- [ ] Mount `/srv/websitestuff/nginx/ditdit` into the nginx container at `/ditdit` (salt), add the server blocks and cert domains

