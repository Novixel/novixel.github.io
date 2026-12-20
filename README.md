# Novixel Labs Website

Source for [novixel.ca](https://novixel.ca), the public website for Novixel Labs, a founder-run business in Dawson Creek, BC.

The site leads with the **Auto Division** (Novixel Labs Auto Division): remote starter and vehicle accessory installs around Dawson Creek, Fort St. John, Chetwynd, and Grande Prairie. Custom software is a quieter secondary offer.

> This repository is public, and GitHub Pages publishes it. Never commit secrets, customer data, private business numbers, or internal URLs. Business plans and private notes belong outside this repository.

## Current Offer

- iDataStart 2-way remote start, **starting at $700 installed**. Gas and diesel, automatic transmissions only, range up to 3,000 ft (varies by vehicle and surroundings).
- Installs on evenings and weekends: mobile, at a shop in Dawson Creek, or at the customer's own shop.
- A **$300 deposit** books each install after compatibility, price, and time are confirmed. It's applied to the total, paid by Interac e-Transfer, carried over for one reschedule with 48 hours' notice, non-refundable on cancellation or no-show, and refunded if Novixel can't complete the install. The site carries no payment links.
- Vehicle accessories: dash cams, backup cameras, lighting, power, trailer wiring, and similar.
- Custom software: trackers, quoting tools, dashboards, websites, and integrations.

## Public Experience

**Get a Remote Start Quote** is the primary conversion. Calling or texting (250) 219-4276 is the main alternative. Software inquiries and scheduling a call are secondary.

Since the 2026-12 refresh the site is a set of real pages (each with its own title, description, H1 and structured data) instead of one tabbed page:

| Page | Purpose |
| --- | --- |
| `/` (`index.html`) | Hub: both divisions, how remote starts work, featured projects |
| `auto/` | Remote starters, booking and deposit, accessories, service area, FAQ |
| `software/` | Custom software, process, GlassTracker case study |
| `projects/` | All projects, with GoToRig (formerly Rig Finder) featured |
| `about/` | The business, its approach, where and when |
| `contact/` | Quote and inquiry form (the only page that loads Turnstile) |
| `game/` | Automation Runner browser game (indexed) |
| `game/block-breaker/` | Block Breaker browser game (indexed) |
| `404.html` | Branded not-found page served by GitHub Pages |

Old tab links are forwarded by `script.js` on the home page: `/?tab=RemoteStarts`, `Services` and `#remotestarts` go to `/auto/`, `Accessories` to `/auto/#accessories`, `Software` and `Products` to `/software/`, `Projects`, `About` and `Contact` to their pages, and `?intent=` to `/contact/?intent=`.

The header and footer are shared: edit them in `scripts/sync-layout.mjs` and run `node scripts/sync-layout.mjs` (CI fails if a page is out of sync). Icons are an inline SVG sprite at `assets/icons.svg` (Lucide, ISC license), built by `scripts/build-icons.mjs`; the site no longer loads Font Awesome.

Supporting public pages:

| Page | Purpose |
| --- | --- |
| `computer-solutions.html` | Selective local technical support |
| `atomic/` | Atomic Diff free resource and project proof |
| `locallarry/` | Local AI assistant project proof |
| `turbo/` | Experimental automation case study |
| `products/ai-starter-kit.html` | Free AI Starter Kit resource |
| `products/youtube-curator.html` | Software service inquiry page |
| `privacy.html` | Inquiry privacy and 12-month retention notice |
| `game.html` | Redirect to `/game/` |

`/rigs/` (Rig Finder, now moving to GoToRig at gotorig.ca) is served by a separate GitHub Pages project site from the `Novixel/rigs` repository under this custom domain, which takes priority over this repo's `rigs/index.html`. That file is a noindexed "Rig Finder is now GoToRig" splash: it goes live automatically once Pages is turned off for `Novixel/rigs`. The path is excluded from `sitemap.xml` and listed in `projectSitePaths` in the validator.

Older URLs remain as tiny noindexed redirect pages that send visitors to `/software/` or another current page. They are excluded from `sitemap.xml`. There is no checkout or download flow.

NovaLite's lander (`try.novalite.app`) returned 404 on 2026-12-06, so the site shows NovaLite as offline project proof with no outbound link. Restore links only after the lander is verified live.

## Inquiry Flow

```text
Browser form
  -> novixel.ca/api/send-email   (Cloudflare intake Worker: Turnstile check)
  -> NovCRM API                  (hosted on Railway)
  -> Google Sheets intake_events
  -> Google Apps Script notifier (email per new intake)
```

The browser sends exactly these JSON keys: `name`, `company`, `email`, `phone`, `help_category`, `workflow_description`, `budget_range`, `preferred_contact_method`, `consent` (boolean), and `cf-turnstile-response`.

- `help_category` values are a contract with the Worker and stayed unchanged in the 2026-12 redesign: `free-workflow-call`, `workflow-audit`, `ai-system`, `custom-software`, `api-integration`, `tech-support`, `product-question`, `other`. The form relabels them: `tech-support` = remote starter install, `product-question` = remote start question, `other` = other accessory install or something else.
- Vehicle details and the visible request label are folded into `workflow_description` by `buildIntakePayload` in `script.js`. Don't add new top-level fields without changing and verifying the Worker first.
- `/contact/?intent=<value>` preselects an allowed value (old `/?tab=Contact&intent=<value>` links are forwarded there). Invalid values are ignored.
- Any 2xx JSON response counts as success unless it says `success: false` or `ok: false`. On errors the site reads only the response's `stage` field; it never shows server details to visitors.

## Repository Structure

- `index.html`, `auto/`, `software/`, `projects/`, `about/`, `contact/`, `game/`: main pages
- `style.css`: shared responsive visual system (dark and light themes)
- `script.js`: theme, legacy tab redirects, intent handling, form modes, and submission
- `scripts/sync-layout.mjs`: shared header and footer; `scripts/build-icons.mjs`: icon sprite
- `game/game.js`, `game/game.css`: Automation Runner (the CSS is shared by both game pages); `game/block-breaker/blocks.js`: Block Breaker
- `Docs/seasonal/`: page sections parked out of season (the home "What do you need?" block, for after winter)
- `images/remote-start/`: remote start ad and social preview image
- `DESIGN.md`: visual and copy reference
- `Docs/agent/`: read-first engineering and project guidance
- `Docs/OPERATIONS.md`: production stack and pending verification work
- `scripts/validate-site.mjs`: dependency-free static validation
- `_config.yml`: keeps internal docs and tooling out of the published site
- `.github/workflows/validate.yml`: CI validation

## Local Preview

There is no build step. Serve the repository root with any static server:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/`. A local server doesn't run the production `/api/send-email` route, and the Turnstile widget only works on novixel.ca.

## Validation

Node.js 22 or later. No package installation is needed.

```powershell
npm run check
git diff --check
```

The validator checks JavaScript syntax, local references and fragments, duplicate IDs, unsafe external links, canonical and indexing metadata, the sitemap, retired-route rules, prohibited commerce/analytics artifacts, the primary CTA, and the approved guidance-file hashes. It does not prove external deployments or account settings.

After layout or interaction changes, also check the served site with keyboard-only navigation, 200% zoom, reduced motion, and phone, tablet, and desktop widths.

## Deployment and External Boundaries

GitHub Pages serves `main` through the custom domain in `CNAME`. Cloudflare sits in front of the site and owns the `/api/send-email` route.

This repository is not the source of truth for Cloudflare rules or secrets, the intake Worker, NovCRM on Railway, Google Sheets or Apps Script, Stripe account state, or the retired download Worker. Verify those directly before reporting them complete. See `Docs/OPERATIONS.md`.

Copyright 2026 Novixel Labs. All rights reserved.
