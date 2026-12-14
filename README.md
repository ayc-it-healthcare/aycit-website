# AYC IT Healthcare website

The static site served at [aycit.org](https://aycit.org). Hand-written HTML, CSS and JavaScript, a single page with a hash router, and no build step. `contact.php` handles the contact form.

## Working on it

- Local preview: `node serve.mjs`, then open http://localhost:8080
- Live deploy package: `powershell -ExecutionPolicy Bypass -File build-live.ps1` writes `..\aycit-deploy-YYYYMMDD.zip`. It adds `?v=` stamps to the CSS and JS and today's date to the sitemap. Extract the zip over the aycit.org document root in cPanel, then check that the live site does not send `noindex`.
- Hidden preview package: `build-preview.ps1` writes `..\aycit-preview-YYYYMMDD.zip` for the `/preview/` folder only. Never extract it at the root.
- Bio-link page: `links/index.html` is served at aycit.org/links for the Instagram, X and TikTok bios. It is noindex, left out of the sitemap and not linked from the site. Its message form posts to `contact.php` as `form=links`.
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

The bcrypt password hashes in the two preview versions are replaced with `$2y$12$REDACTED` in this repository.
