# ditdit.cz

Czech crossroads site for beginners learning radiotelegraphy (CW): methods, apps,
hardware, literature and community. Static site built with Astro (+ Vue islands
for mini tools). See [PLAN.md](PLAN.md) for the full plan and decisions.

## Development

Everything runs in containers (`docker compose` or `podman compose`):

```sh
docker compose run --rm install   # install dependencies (first run, after package.json changes)
docker compose up dev             # dev server on http://localhost:4321 (draft entries visible)
docker compose run --rm build     # production build -> ./dist
docker compose run --rm check     # HTML validation + accessibility (WCAG 2 AA) on ./dist
docker compose run --rm links     # internal link check on ./dist
```

## Content

- Pages: `src/pages/*.mdx` (frontmatter: `title`, `description`, `updated`, `draft`).
  A page with `draft: true` is visible in dev only: production builds leave it out of the
  output, menu, sitemap and `llms.txt` (see `src/scripts/pages.mjs`). The link check fails
  if a published page still links to a draft one.
- Resources: one YAML file per item in `src/data/resources/<category>/` (e.g. `app/lcwo.yaml`); schema in
  `src/content.config.ts`. `draft: true` entries show only in dev.
- Components for MDX: `MorseCode`, `Audio`, `YouTube` (click-to-load,
  youtube-nocookie), `MorsePlayer` (Vue island, `client:visible`).

## Deploy

- Local: `scripts/deploy.sh` (builds in a container, rsyncs `dist/` to the VPS).
- CI: `.github/workflows/ci.yml` deploys on push to `main`. Repository secrets:
  `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_DEST` (`user@host:/path`), optional `DEPLOY_PORT`.
- nginx: `deploy/nginx-ditdit.cz.conf`.

## Licence

Code: MIT ([LICENSE](LICENSE)). Texts: CC BY-SA 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md)).
