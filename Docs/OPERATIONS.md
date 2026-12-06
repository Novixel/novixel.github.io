# Novixel Website Operations Runbook

This runbook covers production systems that live outside this static-site repository. Treat every item as unverified until it has been checked directly in the relevant account or against the live endpoint.

This repository is public. Record only safe evidence here: dates, statuses, and response categories. Never record secret values, internal URLs, customer data, lead counts, local file paths, or payment link URLs. Detailed private records are kept outside the repository.

## Production Stack

| Layer | Service | Owner of truth |
| --- | --- | --- |
| Static site | GitHub Pages, `main` branch, custom domain in `CNAME` | This repository |
| Edge, DNS, `/api/send-email` | Cloudflare (intake Worker with Turnstile verification; Workers Logs enabled) | NovCRM repository and Cloudflare dashboard |
| Intake API | NovCRM API on Railway | NovCRM repository and Railway dashboard |
| Lead storage | Google Sheets (`intake_events`, `audit_log`) | Google account |
| Notifications | Google Apps Script notifier v2: On change trigger plus a 5-minute time trigger, deduplicated by intake id | Google account |

## Status — 2026-12-06

Verified from this repository and public endpoints:

- The site was redesigned around local remote starter installs. The browser intake payload keeps the original field set; see `README.md`.
- The site now accepts the deployed Worker's success response (`{ message }` with no `success` flag). Previously a successful submission could have shown visitors an error.
- Every NovaLite domain returned `404 Application not found`. NovaLite is shown as offline project proof with no outbound link.
- All external links on the site resolved, apart from NovaLite.
- Font Awesome loads with a Subresource Integrity hash.
- Internal docs and tooling are excluded from the published site by `_config.yml`. They remain visible in the public GitHub repository.

Verified after the 2026-12-06 deploy:

- A live submission through novixel.ca was accepted end to end: Turnstile verified by the Worker, the record was stored with vehicle details intact, the notification email arrived, and the page showed "Request Received". The test records and email were then deleted by the owner.
- The deployed intake Worker returns sanitized errors in the `{ ok: false, stage, error }` format and rejects requests without an allowed origin (`403`, stage `origin`).
- Internal docs, tooling, and retired assets return `404` on the published site.

Reported by the owner, not verified here:

- The intake Worker has Workers Logs enabled through `wrangler.jsonc` observability settings.
- Apps Script notifier v2 is installed with On change and 5-minute triggers.
- GitHub Actions jobs are blocked by an account billing lock, so CI validation does not run until billing is fixed. Pages deployment is unaffected.

## Pending Work

- [x] **Intake end-to-end verification** — live submission verified 2026-12-06 (see Status).
- [x] **Worker error responses** — sanitized `{ ok: false, stage, error }` format observed live on 2026-12-06.
- [ ] **Worker validation details.** Confirm field length limits, enum checks, Turnstile hostname/action checks (`contact-intake`), upstream timeout, and that rejected requests create no records. Record the NovCRM session's evidence here.
- [ ] **GitHub billing.** Clear the account billing lock so the `Validate site` workflow runs again.
- [ ] **Retention.** Prove the 12-month purge promised in `privacy.html` runs (count-only dry run first). Notification emails are copies of inquiry records and need the same retention.
- [ ] **Response security headers** (section 1).
- [ ] **HSTS** (section 2).
- [ ] **Stripe.** Deactivate every remaining storefront Payment Link (section 3).
- [ ] **Retired download Worker.** Deploy the secretless retirement handler so its old routes return `410`/`404`, then delete its secrets. Keep private storage objects private.

## 1. Response Security Headers

GitHub Pages can't set headers, so add Cloudflare Response Header Transform Rules for HTML responses:

| Header | Initial value |
| --- | --- |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

Start with `Content-Security-Policy-Report-Only`: `default-src 'self'`; deny objects; restrict base and form targets to the site; allow frames and scripts from `https://challenges.cloudflare.com` for Turnstile; allow styles and fonts from `https://cdnjs.cloudflare.com`; allow images from `'self'` and `data:`. The site uses inline styles in `<noscript>` and JSON-LD blocks, so review real violation reports before enforcing. After all active routes are clean, enforce CSP and recheck the quote form, theme toggle, icons, every tab, and Turnstile on desktop and phone widths.

## 2. HSTS

1. Confirm HTTP-to-HTTPS redirects and certificate coverage for every hostname.
2. Enable `Strict-Transport-Security: max-age=2592000` without `includeSubDomains` or `preload`.
3. Monitor for 30 stable days.
4. Raise to `max-age=31536000` only after that. Adding subdomains or preload needs a separate inventory and approval, because rollback is hard.

## 3. Retire Stripe Payment Links

1. List every active Payment Link in the Stripe account and deactivate all Novixel storefront links.
2. Record only safe dashboard references in private notes. Never copy Payment Link URLs into this repository.
3. Confirm a direct visit can no longer create a Checkout Session, and that no website route links to Stripe.
4. The deposit for installs is requested privately by Interac e-Transfer. If card payment is ever added, send a link privately; don't publish payment links on the site.

## Acceptance Record

For each completed item, record:

- date (UTC) and who did it
- the deployment or account surface, without secrets
- the safe verification command or dashboard view
- expected and observed status or response category
- rollback or recovery result where relevant

`npm run check` is required after public-file changes, but it doesn't complete any item in this runbook.
