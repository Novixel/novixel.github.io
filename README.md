# Novixel Labs Website

Source for [novixel.ca](https://novixel.ca), the public website for Novixel Labs, a founder-run business in Dawson Creek, BC.

The site leads with the **Auto Division** (Novixel Labs Auto Division): remote starter and vehicle accessory installs around Dawson Creek, Fort St. John, and Chetwynd. Custom software is a quieter secondary offer.

> This repository is public, and GitHub Pages publishes it. Never commit secrets, customer data, private business numbers, or internal URLs. Business plans and private notes belong outside this repository.

## Current Offer

- iDataStart 2-way remote start, **starting at $700 installed**. Gas and diesel, automatic transmissions only, range up to 3,000 ft (varies by vehicle and surroundings).
- Installs on evenings and weekends: mobile, at a shop in Dawson Creek, or at the customer's own shop.
- A **$300 deposit** books each install after compatibility, price, and time are confirmed. It's applied to the total, paid by Interac e-Transfer, carried over for one reschedule with 48 hours' notice, non-refundable on cancellation or no-show, and refunded if Novixel can't complete the install. The site carries no payment links.
- Vehicle accessories: dash cams, backup cameras, lighting, power, trailer wiring, and similar.
- Custom software: trackers, quoting tools, dashboards, websites, and integrations.

## Public Experience

**Get a Remote Start Quote** is the primary conversion. Calling or texting (250) 219-4276 is the main alternative. Software inquiries and scheduling a call are secondary.

`index.html` is an accessible tab interface: Home, Remote Starts, Accessories, Software, About, and Contact. The retired tab names `Services`, `Projects`, and `Products` resolve as aliases (`RemoteStarts`, `Software`, `Software`), so older links keep working.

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
| `game.html` | Interactive lab page (noindexed) |

`/rigs/` (Rig Finder, a free resource on the Software tab) is not in this repository. It is a separate GitHub Pages project site from the `Novixel/rigs` repository, served under this custom domain, so it is excluded from `sitemap.xml` and listed in `projectSitePaths` in the validator.

Older URLs remain as tiny noindexed redirect pages that send visitors to the Software tab or another current page. They are excluded from `sitemap.xml`. There is no checkout or download flow.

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
- `/?tab=Contact&intent=<value>` preselects an allowed value. Invalid values are ignored.
- Any 2xx JSON response counts as success unless it says `success: false` or `ok: false`. On errors the site reads only the response's `stage` field; it never shows server details to visitors.

## Repository Structure

- `index.html`: primary content and quote form
- `style.css`: shared responsive visual system (dark and light themes)
- `script.js`: theme, accessible tabs, tab aliases, intent handling, form modes, and submission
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
