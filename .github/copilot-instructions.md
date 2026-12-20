# Novixel Labs Website — AI Coding Instructions

## Read First

Start at `Docs/agent/README.md` and follow its required reading order. Inspect current project evidence before relying on this summary.

## Public Repository Warning

This repository is public and published by GitHub Pages. Never commit secrets, tokens, customer submissions, lead counts, internal service URLs, local file paths, payment link URLs, or private business plans.

## Project Overview

This is the static GitHub Pages site for **Novixel Labs** in Dawson Creek, BC. Since 2026-12-06 it leads with its **Auto Division** ("Novixel Labs Auto Division"); the business name stays Novixel Labs: remote starter installs first, then vehicle accessories. Custom software is a secondary offer. It uses vanilla HTML, CSS, and JavaScript with no build step.

Public copy must not imply a staff size or disclose founder, family, revenue, customer-count, or other private details. Don't claim insurance, certifications, warranties, install times, or experience unless the owner confirms them. Don't advertise oilfield, fleet communications, two-way radio, rig phone, or cell booster services.

## Offer and Conversion

- Primary CTA: **Get a Remote Start Quote**, opening the quote form. Main alternative: call or text `(250) 219-4276`.
- Remote start: starting at $700 installed; gas and diesel; automatics only; up to 3,000 ft range with the "varies by vehicle and surroundings" disclaimer; compatibility and final price confirmed before booking.
- $300 deposit to book, applied to the total, by Interac e-Transfer, one reschedule with 48 hours' notice, non-refundable on cancellation or no-show, refunded if Novixel can't complete the install.
- Service area: Dawson Creek, Fort St. John, Chetwynd, Grande Prairie, and surrounding areas, on evenings and weekends.
- Public email: `Novixel@novixel.ca`.
- No Stripe links, storefront, paid downloads, GTM, analytics, or newsletter collection. NovaLite is offline: don't link `try.novalite.app` until it's verified live.

## Structure

`index.html` tabs: Home, RemoteStarts, Accessories, Software, About, Contact. `Services`, `Projects`, and `Products` are aliases in `script.js` for older links.

Active supporting pages: `computer-solutions.html`, `atomic/`, `locallarry/`, `turbo/`, `products/ai-starter-kit.html`, `products/youtube-curator.html`, `privacy.html`. Retired URLs stay as noindexed redirect pages. Keep the verification file `9nq6lcsfatmhwo88nljxyzex811oci.html`. Don't recreate `archive/`, `products/PRODUCT_TEMPLATE.html`, or `products/products-data.js`.

## Contact Contract

The form posts JSON to same-origin `/api/send-email` with exactly: `name`, `company`, `email`, `phone`, `help_category`, `workflow_description`, `budget_range`, `preferred_contact_method`, `consent` (boolean), `cf-turnstile-response`.

`help_category` and `?intent=` values: `free-workflow-call`, `workflow-audit`, `ai-system`, `custom-software`, `api-integration`, `tech-support`, `product-question`, `other`. These are a contract with the Worker; relabel in the UI rather than changing values. Vehicle details go into `workflow_description` via `buildIntakePayload`.

Preserve bounded fields, consent, Turnstile action `contact-intake`, generic user-facing errors, and phone/email fallbacks. Never show upstream bodies, tokens, or internal URLs in the browser.

## Interaction and Accessibility

The homepage navigation is an ARIA tab interface: roving `tabindex`, Left/Right/Home/End, synchronized `aria-selected` and panels, URL state, and intentional focus when a CTA opens a panel. Supporting pages use `<nav>` links with `aria-current`. Keep visible `:focus-visible` styles, reduced-motion handling, zoom/reflow, responsive Turnstile, and announced form status.

## Validation

Run `npm run check` after public-file changes. It doesn't prove Cloudflare, NovCRM (Railway), Google Sheets or Apps Script, or Stripe state; see `Docs/OPERATIONS.md`.
