# Dist Pipeline Notes

`npm run build` and `npm run build:dist` both create a fresh, complete `dist/` from canonical sources. The workflow first runs `check:partials`, which fails before `dist/` is touched if a header or footer region is stale or invalid. It then removes the old package, generates and verifies CSS and JavaScript directly in `dist/`, copies public assets, rewrites packaged HTML, generates the production service worker, and verifies the package. Standalone `build:css` and `build:js` write only their respective bundles without clearing other output. Source HTML remains readable and usable without generated `.min` files. Packaged HTML receives `data-vista-build="production"` to enable the installation and offline controls. Root `netlify.toml` runs the full build and publishes `dist/`.

## Copied HTML pages

`scripts/build-dist.mjs` automatically discovers all regular root `*.html` files. It packages them according to the source asset-tag contract, rewrites their production references, and includes them in the generated worker's precache list. Packaged pages contain the already synchronized header and footer regions, including their marker comments; the build does not render partials. The worker uses the list after explicit offline activation or when updating a confirmed offline installation. No separate page list or fixed package page count is maintained here; see [New root pages](#new-root-pages) for page requirements.

## New root pages

Enforced by the build (`scripts/build-dist.mjs`):

- Exactly one `<html>` element without `data-vista-build`, one `href="css/style.css"` stylesheet reference, and one `<script>` with `src="js/script.js?vista-dev-1"`.
- `404.html` is served at arbitrary URLs, so it uses root-relative paths instead: `/css/style.css` and `/js/script.js?vista-dev-1`.
- References to `assets/img/src/` images are rewritten to matching optimized files when available; otherwise, the source images must exist and are copied as-is.

Enforced by `qa:fast` (and `check:partials` also by the build):

- `check:partials`: valid header and footer marker regions, header before footer (see the [workflow guide](settings.md#shared-header-and-footer)). In `404.html`, synchronized links and sources are rendered root-relative.
- `check:jsonld`: exactly one `<meta name="ld-json">` referencing a JSON file in `assets/seo/` and exactly one embedded `<script type="application/ld+json" data-seo-jsonld="fallback">`; both must contain equivalent parsed JSON, so they are updated together.
- `check:links` and `check:image-descriptors`: valid local references and `srcset` width descriptors.

Maintenance conventions (not checked automatically):

- Follow the existing `assets/seo/ld-<page>.json` naming pattern for the external JSON-LD file.
- Keep page-specific content in `404.html` root-relative as well.
- Provide page-specific title, description, canonical URL, and Open Graph and Twitter metadata on the public origin.
- Add indexable pages to `sitemap.xml`; `check:links` verifies existing entries but does not require new ones.

## Generated production paths

- `css/style.min.css`
- `js/script.min.js`
- `pwa/service-worker.js`, generated from current distribution assets

## Copied asset paths

- `js/theme-init.js`
- `site.webmanifest`
- `robots.txt`
- `sitemap.xml`
- `_headers`
- `_redirects`
- `assets/fonts/`
- `assets/seo/`
- `assets/img/icons/`
- `assets/img/logo/`
- `assets/img/og/`
- `assets/img/optimized/`
- `assets/img/screenshots/`
- `assets/img/shortcuts/`
- `assets/img/ui/`

## Licensing documents

The build copies the two root documents directly and the upstream license files with their asset directories. Distribution verification requires all five files.

- `LICENSE.md`
- `THIRD-PARTY-NOTICES.md`
- `assets/fonts/Inter-OFL.txt`
- `assets/fonts/Manrope-OFL.txt`
- `assets/img/icons/Tabler-Icons-MIT.txt`

## Excluded development-only paths

- `css/style.css`
- `css/modules/`
- `js/script.js`
- `js/features/`
- `assets/img/src/`
- `assets/img/optimized/test/`
- `assets/img/optimized/.gitkeep`
- `partials/` (distribution verification fails if it is packaged)
- `scripts/`
- `node_modules/`
- `postcss.config.cjs`
- `docs/`
- `README.md`
- `package-lock.json`

## Final npm scripts related to dist

- `npm run dist:clean`
- `npm run build:css`
- `npm run build:js`
- `npm run build:dist`
- `npm run build` (alias of `build:dist`)
- `npm run preview` (inspects an already built `dist/`; does not rebuild)

[`package.json`](../package.json) is authoritative for these scripts; the maintained [workflow guide](settings.md) covers command usage and local preview.

The output paths above are relative to `dist/`. Source-tree copies of `css/style.min.css` and `js/script.min.js` are obsolete and ignored. `dist/` is generated and must not be edited or committed.
