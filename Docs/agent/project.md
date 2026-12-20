# Novixel Labs Website Project Charter

## Purpose

`novixel.ca` is the public website for **Novixel Labs**, a founder-run business based in Dawson Creek, BC. Since the 2026-12-06 direction change it leads with its **Auto Division** ("Novixel Labs Auto Division"): remote starter installs first, then other vehicle accessories. Custom software remains a quieter secondary offer on the `/software/` and project pages. Its job is to help a local customer understand the offer and price, and request a quote with minimal friction.

Name consistency: the business name cannot change, so the site, structured data, and the single Google Business Profile all use exactly "Novixel Labs" with phone (250) 219-4276. "Auto Division" is a descriptor on the site and social profiles, never part of the Google Business Profile name. Never create separate Google profiles per division (computer, automotive, software).

The website must describe what Novixel Labs can support honestly. Personal biography, family information, staffing implications, revenue, customer counts, and unsupported outcome claims are outside the public story. Do not claim insurance, certifications, warranties, install durations, or years of experience unless the owner confirms them.

## Primary Outcome

The primary conversion is a quote request through **Get a Remote Start Quote**. Calling or texting `(250) 219-4276` is the main alternative. Software inquiries and scheduling a call are secondary paths. Product purchases, checkout fulfillment, behavioral analytics, and newsletter collection are not active website outcomes.

The public contact identity is `Novixel@novixel.ca` and `(250) 219-4276`. Every NovaLite link from this website must use the dedicated lander at `https://try.novalite.app`. As of 2026-12-06 every NovaLite domain returned `404 Application not found`, so the site carries no live NovaLite links: the project is shown as offline proof and the retired NovaLite routes (`bots.html`, `novatrade.html`, `tradingbots.html`) redirect to `/software/`. Restore links only after the lander is verified live.

## Current Offer (owner-confirmed 2026-12-06)

- iDataStart 2-way remote start, starting at $700 installed; gas and diesel; automatic transmissions only; up to 3,000 ft range with the disclaimer that range varies and compatibility and final price are confirmed before booking.
- Installs on evenings and weekends only.
- A $300 deposit books each install after compatibility, price, and time are confirmed. It is applied to the install total, paid by Interac e-Transfer, non-refundable on customer cancellation or no-show, carried over for one reschedule with at least 48 hours' notice, and refunded if Novixel cannot complete the install. Payment is requested privately; the site carries no payment links (Stripe links remain retired unless a new decision is made).
- Service area: mobile around Dawson Creek, Fort St. John, Chetwynd, Grande Prairie (AB), and surrounding areas; shop space in Dawson Creek; or at the customer's own shop.
- Vehicle accessories (dash cams, cameras, lighting, power, trailer wiring, and similar).
- Out of scope: oilfield, fleet communications, two-way radio, rig phone, and cell booster services. Do not advertise them.

## Audiences

- Local drivers in the Peace Region who want a remote starter or vehicle accessory installed.
- Local businesses that need custom software, a tracker, dashboard, website, or integration.
- Prospective clients evaluating Novixel Labs software through selected projects, experiments, and free resources.

## Product Direction

Lead with the remote start offer, its price, and the service area. The home, `/auto/` (remote starts and accessories), about, and contact pages should make the price, constraints, and next step obvious. The `/software/` and project pages demonstrate capability but must not compete with the quote funnel or imply a supported storefront.

Keep these distinctions explicit:

- **Service:** work a prospective client can inquire about.
- **Proof:** a real system or experiment that demonstrates relevant capability.
- **Free resource:** material available without purchase or an email gate.
- **Retired route:** a noindexed compatibility page that directs visitors to current services or contact.

Do not restore Stripe links, paid download fulfillment, public commerce metadata, GTM, or another client-side analytics system without a new explicit business decision and a verified operational design.

## Experience Direction

The visual identity is a practical dark lab-inspired system with a usable light theme. Preserve the established brand tokens and components in `style.css`, while keeping content readable and controls reachable across narrow, intermediate, and wide layouts.

Since the 2026-12 refresh the site uses real pages (`/`, `/auto/`, `/software/`, `/projects/`, `/about/`, `/contact/`, `/game/`) with one shared header and footer kept in sync by `scripts/sync-layout.mjs`. The active nav link comes from `<body data-section>`. There is no tab interface any more; old tab links are forwarded (see Public Contracts).

Respect reduced-motion preferences, enlarged text, keyboard navigation, visible focus, and small screens. The core contact path must still expose email and scheduling alternatives when JavaScript or Turnstile cannot run.

## Public Contracts

- `GET /contact/?intent=<value>` selects only an allowlisted intent. Old `/?tab=Contact&intent=<value>` and `/?intent=<value>` links are forwarded there by `script.js`.
- Allowed intent values are `free-workflow-call`, `workflow-audit`, `ai-system`, `custom-software`, `api-integration`, `tech-support`, `product-question`, and `other`. They are shared with the external intake Worker, so they did not change in the 2026-12 redesign; instead the form relabels them (`tech-support` = remote starter install, `product-question` = remote start question or compatibility check, `other` = other accessory install or something else).
- Old homepage tab links keep working: `?tab=` or `#` with `Home` stays on `/`; `RemoteStarts` and `Services` go to `/auto/`; `Accessories` to `/auto/#accessories`; `Software` and `Products` to `/software/`; `Projects`, `About` and `Contact` to their pages. Names are case-insensitive. Keep this map in `script.js` (`NOVIXEL_LEGACY_TABS`) while old links are in circulation.
- The browser still sends only the original intake field set. Vehicle details and the visible request label are folded into `workflow_description` by `buildIntakePayload` in `script.js`; do not add new top-level intake fields without first changing and verifying the Worker.
- `POST /api/send-email` is the same-origin inquiry boundary. The browser sends bounded form data and a Turnstile token; validation and persistence occur outside this repository.
- Public copy promises a 12-month retention period for inquiries that do not become client relationships and directs access or deletion requests to the public email address.

## System Boundaries

This repository contains the static HTML, CSS, JavaScript, metadata, route compatibility pages, documentation, and dependency-free validation used by GitHub Pages.

`/rigs/` is this repository's "Rig Finder is now GoToRig" page (`rigs/`). It links to https://gotorig.ca, offers a one-tap move of the old app's saved sites to GoToRig (`rigs/move.js`), and `rigs/sw.js` retires the old app's offline worker on phones that still have it. GoToRig itself is the separate `Novixel/rigs` repository, hosted on Railway; GitHub Pages for that repository is switched off (2026-12-22), so it no longer serves `/rigs/`.

The following concerns are external and must be inspected at their own source of truth before making operational claims:

- Cloudflare routing, response headers, CSP reporting, HSTS, Turnstile keys, and the `/api/send-email` Worker.
- NovCRM validation, storage, notifications, lead status, retention holds, and deletion maintenance (NovCRM API on Railway; leads in Google Sheets; Apps Script email notifier).
- Stripe Payment Link account state, retired download Worker deployment, R2 privacy, and secret removal.
- Google Apps Script schedules or other account-level automation.

Repository content may describe the required contract, but it is not proof that an external deployment or account setting is current.

## Technology and Delivery

- Static HTML, CSS, and vanilla JavaScript; no production build step.
- GitHub Pages deployment from `main`, with the custom domain recorded in `CNAME`.
- Shared visual rules in `style.css` and interactive behavior in `script.js`.
- Dependency-free Node validation in `scripts/validate-site.mjs`, run locally with `npm run check` and in GitHub Actions.

Prefer a narrow change to the existing site over adding a framework, bundler, client-side state library, or analytics dependency.

## Definition of Project Success

The project succeeds when:

- Prospective clients can understand the offer and submit a useful inquiry on supported screens and input methods.
- Public claims, routes, contact identity, NovaLite links, privacy information, and project statuses match current reality.
- Retired sales and analytics surfaces cannot be mistaken for active capabilities.
- Invalid or failed inquiries do not create side effects, and accepted inquiries have durable external evidence.
- Static validation passes and important behavior is also checked in a served browser and, when applicable, against the live external boundary.
- Documentation distinguishes repository facts from external plans, configuration, and verified runtime results.
