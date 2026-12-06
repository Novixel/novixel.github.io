# READ FIRST — Project Agent Guide

Read this file at the start of every agent session before evaluating, planning, editing, reviewing, or running project work.

## Alignment Status

- Mode: `ALIGNED`
- Target project: `Novixel Labs Website`
- One-time alignment: `Completed 2026-08-06`
- Evidence reviewed: active and compatibility-route HTML, shared CSS and JavaScript, public metadata, `CNAME`, root documentation, the approved business direction and retirement decisions, and the repository validator and CI contract.
- External boundary: Cloudflare, NovCRM, Stripe, R2, and Google account or deployment state requires separate live verification and is not proven by this repository.
- Direction change: 2026-12-06 the owner approved leading with local remote starter and vehicle accessory installs, with custom software secondary. `project.md` records the current offer, deposit terms, and exclusions.
- Public repository: never commit secrets, customer data, lead counts, internal URLs, local paths, or private business plans. Private records live outside this repository.
- Next action: maintain these documents narrowly when verified behavior or approved direction changes; do not rerun the one-time alignment prompt unless explicitly asked.

## Required Reading Order

Read these files completely in this order:

1. `Docs/agent/README.md`
2. `Docs/agent/project.md`
3. `Docs/agent/Identity.md`
4. `Docs/agent/Core.md`
5. Any task-relevant project documentation, scoped agent instructions, and current project evidence

Resolve these paths from the project root. The project root is the nearest ancestor containing both `AGENTS.md` and `Docs/agent/README.md`. If that root cannot be identified confidently, inspect the surrounding structure before proceeding.

## What Each File Governs

- `README.md` is the read-first entrypoint, alignment record, and reading-order guide.
- `project.md` defines the specific project's purpose, users, scope, constraints, direction, and success criteria.
- `Identity.md` defines the responsible engineer's role, mindset, decision priorities, communication, and ethical commitments.
- `Core.md` defines the reusable engineering, quality, responsive-design, accessibility, efficiency, security, and verification standards.
- `ALIGN_PROJECT_PROMPT.md` is a one-time bootstrap prompt. It is not part of routine session reading and must not be rerun without an explicit request.

The root `AGENTS.md` exists only to make this README discoverable. Keep detailed guidance here rather than duplicating it at the root.

## Evidence Standard

Documentation describes intent and constraints, but it is not proof that a capability is implemented. Before making a consequential claim or change, inspect the relevant current project evidence.

Keep these categories distinct:

- **Fact:** directly supported by current evidence.
- **Inference:** a reasoned conclusion that has not been directly verified.
- **Plan:** approved or proposed future work.
- **Unknown:** information the available evidence does not establish.
- **Verified result:** an observed outcome with the check and conditions recorded.

Never present a plan, placeholder, example, or inference as delivered behavior. Surface material conflicts or stale guidance instead of silently choosing the most convenient interpretation.

For this project, repository checks prove only repository state. A passing site validator does not prove live DNS, Cloudflare rules, Turnstile validation, NovCRM persistence, Stripe deactivation, Worker retirement, R2 privacy, or account-level secret removal.

## One-Time Alignment and Ongoing Maintenance

The one-time alignment was completed on 2026-08-06. Do not perform another wholesale alignment unless the user explicitly requests it or the project has fundamentally changed.

After alignment:

- Make narrow documentation updates when verified behavior, constraints, or approved direction materially changes.
- Preserve valid guidance and intentional decisions; routine tasks do not authorize broad rewrites.
- Keep `Identity.md`, `Core.md`, and `ALIGN_PROJECT_PROMPT.md` identical to the approved reusable Outreach baseline unless the user explicitly changes that decision.
- Re-run `npm run check` after public-route or documentation changes, then perform proportionate served-browser and live-boundary verification.

## Instruction Precedence and Conflicts

Higher-priority governing instructions and the user's current request take precedence over this documentation set.

Within this set, `project.md` provides project-specific truth, `Identity.md` defines engineering conduct, and `Core.md` supplies the normative quality and ethical baseline. Apply the most specific verified guidance without silently weakening safety, accessibility, privacy, security, correctness, or user trust.

If instructions materially conflict and current project evidence cannot resolve the conflict safely, state the conflict and request direction.

## Every-Session Checklist

- Read the four required agent documents in order.
- Inspect current evidence relevant to the task instead of relying on stale assumptions.
- Preserve unrelated user changes and confirm the repository boundary before editing.
- Keep facts, inferences, plans, unknowns, and verified results clearly separated.
- Follow the service-led, inquiry-first project direction without restoring retired commerce or analytics implicitly.
- Update only the documentation made inaccurate by an approved project change.
- Report repository verification separately from live external verification.
