# AYC IT Healthcare website

The static site served at [aycit.org](https://aycit.org). Hand-written HTML, CSS and JavaScript with no build step. Seven pages: `/`, `/services/`, `/industries/`, `/demos/`, `/meridian/`, `/equinox/` and `/contact/`. Old `#hash` links on the home page redirect to them. `contact.php` handles the contact form.

## Working on it

- Local preview: `node serve.mjs`, then open http://localhost:8080
- Live deploy package: `powershell -ExecutionPolicy Bypass -File build-live.ps1` writes `..\aycit-deploy-YYYYMMDD.zip`. It adds `?v=` stamps to the CSS and JS on every page and today's date to the sitemap. A new page goes in its `$pages` list and in `sitemap.xml`. Extract the zip over the aycit.org document root in cPanel, then check that the live site does not send `noindex`.
- `build-preview.ps1` only handled the old one-page site, so it now stops with a message. Preview locally instead.
- Equinox app pages: `equinox/privacy`, `terms`, `cookies`, `health-data`, `support` and `delete-account` are generated from the app's legal text, so don't edit them here. The App Store and the app link to them and to `/equinox/`, so those addresses can't change.
- Bio-link page: `links/index.html` is served at aycit.org/links for the Instagram, X and TikTok bios. It is noindex, left out of the sitemap and not linked from the site. Its message form posts to `contact.php` as `form=links`.
- Design rules (colour, type, spacing) are at the top of `style.css`. Navy fills mean "you can press this", mauve marks the start of a page, and green, amber and red are only for status.
- `404.html` is served for missing pages (`ErrorDocument` in `.htaccess`). It is noindex and not in the sitemap.
- Testing `contact.php`: run `php -S 127.0.0.1:8092 -d SMTP=127.0.0.1 -d smtp_port=2525 -d sendmail_from=contact@aycit.org` against a local SMTP catcher, so nothing is sent. The host runs PHP 8.2.

## Version history

Each commit is one saved version of the site, dated when that version was made. Each tagged commit holds a deploy package exactly as it was built for upload, and the last commit holds the source tree the build scripts read.

| Date | Tag | What changed |
|---|---|---|
| 2026-09-11 | | Launch on ayc.it.com as AYC IT Healthcare Technologies (rebranded from ACE) |
| 2026-09-26 | `preview-20260926` | Move to aycit.org behind a private-preview login gate |
| 2026-10-01 | `preview-20261001` | Preview logins updated |
| 2026-10-05 | `deploy-20261005` | Login gate removed, public build |
| 2026-10-19 | `preview-20261019` | All-healthcare rebuild (preview package) |
| 2026-10-20 | `deploy-20261020` | Live build of the rebuild, plus build scripts |
| 2026-11-17 | `deploy-20261117` | Research & technical development rebrand |
| 2026-11-17 | | Source tree |
| 2026-12-11 | `deploy-20261211` | Equinox tab: medication adherence tracker |
| 2026-12-14 | `deploy-20261214` | Bio-link page at /links with a message form |
| 2026-12-14 | | Source tree |
| 2026-12-18 | `deploy-20261218` | Equinox app pages: privacy, terms, support and more |
| 2026-12-21 | `deploy-20261221` | Seven real pages for search, replacing the hash router |
| 2026-12-21 | | Source tree |
| 2026-12-29 | `deploy-20261229` | Redesign: palette 1161, Atkinson Hyperlegible Next (self-hosted), logo-led hero, 404 page, fuller structured data |
| 2026-12-29 | | Source tree |
| 2026-12-29 | `deploy-20261229b` | Meridian page: a working phone app for each of the 11 fields (`meridian.js`) |
| 2026-12-29 | | Source tree |
| 2026-12-29 | `deploy-20261229d` | Privacy page (`/privacy/`); one AdSense space at the bottom of pages and `/links/`, off until `ads.js` has an ad unit |
| 2026-12-29 | | Source tree |

The bcrypt password hashes in the two preview versions are replaced with `$2y$12$REDACTED` in this repository.
