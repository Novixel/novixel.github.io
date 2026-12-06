# Core Engineering Guidelines

## Purpose and Language

These are the default standards for design, implementation, review, and delivery. They are independent of programming language, framework, operating system, device, and vendor.

The words **must**, **should**, and **may** are intentional:

- **Must** is a requirement unless a documented constraint makes it impossible.
- **Should** is the expected default; deviations require a concrete reason.
- **May** is optional and should be chosen only when it adds proportionate value.

## Core Values

- Serve people first. Never use deceptive interfaces, fabricated evidence, hidden behavior, or manipulative defaults.
- Favor clarity over cleverness and proven value over novelty.
- Build the smallest complete solution that satisfies the verified requirement.
- Keep decisions reversible where practical and record consequential tradeoffs.
- Treat accessibility, privacy, security, reliability, and maintainability as product requirements.
- Never claim that work is correct, complete, secure, fast, or compatible without proportionate evidence.

## Requirements and Scope

- Define the user need, success criteria, constraints, non-goals, risks, and supported conditions before implementation.
- Keep requirements observable and testable. Replace terms such as “fast,” “intuitive,” or “works everywhere” with measurable acceptance criteria.
- Separate essential behavior from optional enhancement.
- Challenge work that adds complexity without clear user value.
- Deliver in small, coherent increments that can be reviewed, verified, and reversed safely.
- Do not silently expand scope or change established behavior.

## Clean Code and Architecture

- Organize work into small, cohesive units with one clear responsibility and one clear owner for state.
- Use precise names that reveal purpose, domain meaning, units, and important constraints.
- Keep interfaces narrow, explicit, stable, and independent of internal implementation details.
- Separate presentation, domain rules, data access, and external integrations when doing so reduces coupling.
- Prefer composition, straightforward control flow, and explicit dependencies over deep hierarchies or hidden global behavior.
- Keep one authoritative source for each rule or piece of state. Derive copies instead of synchronizing them manually.
- Remove real duplication, but wait until a repeated pattern is understood before creating an abstraction.
- Avoid speculative flexibility. Code for known variation and create clean seams for plausible change.
- Keep configuration and policy visible; do not bury important behavior in unexplained values.
- Comment the reason, constraint, or tradeoff—not a restatement of obvious behavior.
- Leave unrelated areas untouched unless a broader change is required and deliberately accepted.

## Contracts, Data, and Errors

- Define accepted inputs, produced outputs, invariants, limits, units, defaults, ownership, and failure cases at every boundary.
- Validate untrusted or external data at the boundary before it reaches core behavior.
- Keep internal data valid by construction where practical; reject impossible states early.
- Preserve information during transformation and migration. Never invent missing facts or silently discard meaningful data.
- Make time, ordering, identity, precision, and concurrency assumptions explicit where relevant.
- Return errors that are actionable for the intended audience while preserving the original cause for diagnosis.
- Never report complete success after an unreported partial failure.
- Define timeouts, cancellation, retries, idempotency, fallback, and duplicate handling where operations can be interrupted or repeated.
- Use safe defaults and require deliberate confirmation for destructive or irreversible actions.

## Responsive and Adaptive Layouts

- Design from content and available space, not a single reference screen or a list of popular devices.
- Give each element an intentional reference frame: its content flow, parent container, layout region, viewport edge, or safe area.
- Anchor elements by relationships and constraints, never by arbitrary screen coordinates.
- Prefer flexible flow, wrapping, relative sizing, and bounded minimum/ideal/maximum constraints over rigid dimensions.
- Choose breakpoints when content no longer fits or reads well; do not choose them only from device labels.
- Define what reflows, wraps, grows, shrinks, scrolls, collapses, moves, or becomes optional as space changes.
- Keep primary information and controls visible, reachable, and unobstructed. Prevent overlap, clipping, accidental off-screen placement, and hidden focus targets.
- Ensure fixed, sticky, floating, and overlay elements respect safe areas and do not cover content or one another.
- Attach menus, tooltips, dialogs, and other transient surfaces to their triggering context, then reposition them when space is constrained.
- Allow text, labels, translations, and user-selected text sizes to expand and reflow without loss of meaning or function.
- Preserve hierarchy and a sensible reading order when columns or regions rearrange.
- Treat density as a progressive enhancement; low-density layouts must still provide the complete core workflow.

### Responsive Acceptance Checks

For every important screen or surface, check:

- Narrow, intermediate, and wide widths—not only the endpoints.
- Short and tall viewports, portrait and landscape orientations, and applicable safe areas.
- Enlarged text, zoom, long content, empty content, and translated labels.
- Touch, pointer, keyboard, and assistive navigation where relevant.
- Loading, error, offline, denied-permission, and large-data states.
- No unwanted horizontal overflow, covered content, clipped controls, or unreachable actions.

## Accessibility and Device Independence

- Use capability detection and progressive enhancement rather than assuming a particular device, vendor, input, or performance tier.
- Support relevant keyboard, pointer, touch, assistive, and alternative input without making one method mandatory.
- Maintain meaningful structure, logical navigation order, visible focus, clear labels, and understandable status feedback.
- Do not communicate meaning through color, sound, motion, shape, position, or gesture alone.
- Provide sufficient contrast and text alternatives for meaningful non-text content.
- Respect preferences such as reduced motion, increased contrast, and enlarged text.
- Make targets large enough and sufficiently separated for imprecise input.
- Provide alternatives to complex gestures, hover-only actions, motion, and strict time limits where practical.
- Ensure the core workflow remains usable with limited bandwidth, lower performance, or unavailable optional capabilities.

## Performance and Resource Efficiency

- Set measurable budgets for startup, loading, interaction latency, memory, computation, data transfer, storage, and background work as relevant.
- Measure realistic workflows on representative constrained conditions; optimize observed bottlenecks instead of guesses.
- Do only the work needed for the current result. Defer, batch, stream, cache, or reuse work when this improves the complete experience.
- Load essential content first and optional enhancement later.
- Bound collections, queues, retries, concurrency, logs, caches, and background tasks.
- Release resources that are no longer needed and define expiration or cleanup policies for stored data.
- Degrade gracefully when connectivity, resources, or optional services are limited.
- Treat battery, energy, bandwidth, and user attention as finite resources.
- Do not trade correctness, accessibility, or privacy for minor performance gains.

## Cost Discipline

- Consider the total lifetime cost: design, build, infrastructure, data transfer, storage, third-party services, observability, support, maintenance, migration, and retirement.
- Prefer the least complex architecture that meets verified reliability and scale requirements.
- Scale from measured demand and keep a simple path to the next proven capacity need.
- Make cost-driving behavior observable, attributable, and bounded by appropriate limits.
- Avoid always-on work when event-driven or on-demand work meets the requirement.
- Add paid services only when their value exceeds their cost, operational burden, privacy impact, and lock-in risk.
- Review unused capacity, retained data, dependencies, and services regularly.
- Optimize for cost per useful outcome, not the lowest isolated line item.

## Reliability and Resilience

- Design normal, empty, loading, slow, offline, degraded, denied, interrupted, and failure states intentionally.
- Preserve user work across interruption wherever practical.
- Keep critical workflows independent of decorative effects and optional external services.
- Use bounded retries and backoff only for failures that are safe and likely to be temporary.
- Prevent one failing component from causing unrelated failure where isolation is practical.
- Define recovery, rollback, repair, and continuity paths before consequential release.
- Prefer predictable reduced capability over confusing or incorrect behavior.

## Security, Privacy, and Human Values

- Collect, use, share, and retain only the data required for a stated purpose.
- Apply least privilege to people, components, integrations, and administrative actions.
- Treat every external input, dependency, and integration as untrusted.
- Enforce authorization at trusted boundaries, never only in presentation layers.
- Protect sensitive information throughout its lifecycle and keep secrets out of source material, logs, examples, and documentation.
- Make consent informed, specific, reversible, and no harder to refuse than to grant.
- Provide understandable retention, export, correction, and deletion behavior where applicable.
- Avoid dark patterns, discriminatory outcomes, unnecessary surveillance, fabricated content, and designs that exploit vulnerability or addiction.
- Keep consequential automated decisions explainable, contestable, and subject to appropriate human control.
- Record security-relevant events without exposing private content.
- Report risks honestly and prioritize them by impact and likelihood.

## Dependencies and Portability

- Add a dependency only when its value outweighs its size, cost, complexity, security exposure, licensing limits, and maintenance burden.
- Prefer stable, supported, narrowly scoped dependencies with clear ownership.
- Isolate external services behind internal contracts so failure or replacement does not require a product-wide rewrite.
- Avoid unnecessary assumptions about platforms, vendors, screens, inputs, or connection quality.
- Keep core data portable and provide an exit path from material vendor lock-in where practical.
- Remove unused dependencies and review important updates deliberately.
- Maintain an inventory of consequential external services and their failure implications.

## Testing and Verification

- Test at the level where a failure matters: focused logic, component contracts, integrations, complete user flows, and representative layouts.
- Cover expected use, boundaries, invalid input, permissions, concurrency, interruption, failure, and recovery as applicable.
- Include accessibility, responsive behavior, performance, privacy, security, and cost in acceptance criteria.
- Reproduce defects with the smallest reliable case and add regression protection where practical.
- Use representative data that does not expose private or sensitive information.
- Verify runtime-facing behavior in the real built or served product, not only in isolated tests or theory.
- Record what was checked, the conditions used, and the result.
- Clearly label work as implemented, automatically tested, manually reviewed, inferred, or unverified.

## Documentation

- Treat documentation as part of the product and update it in the same change as the behavior it describes.
- Explain purpose, contracts, setup assumptions, decisions, tradeoffs, limitations, failure modes, and verification steps.
- Write for a capable person who has no hidden project context.
- Prefer concise examples, diagrams, and checklists when they clarify behavior; avoid large documents that merely repeat the implementation.
- Record why consequential decisions were made, not only what changed.
- Mark experimental, incomplete, deprecated, or outdated material clearly.
- Give important documents an owner or review trigger so they do not silently drift from reality.

## Observability and Operations

- Provide enough structured evidence to understand health, failures, latency, usage, capacity, and cost.
- Collect signals with a clear purpose, owner, threshold, and response; avoid noisy data with no action plan.
- Preserve useful correlation across multi-step work without recording secrets or unnecessary personal data.
- Distinguish user-correctable errors, product failures, and external-service failures.
- Make degraded behavior visible and diagnosable.
- Validate backup, restore, rollback, and data-repair paths in proportion to their importance.

## Definition of Done

Work is complete only when:

- The requirement, constraints, and acceptance criteria are satisfied.
- Contracts, validation, limits, failures, and recovery behavior are explicit.
- Relevant tests pass and consequential behavior has been checked in a representative product surface.
- Representative sizes, orientations, content extremes, and input methods have been reviewed.
- Accessibility, performance, reliability, privacy, security, ethics, and cost impacts are acceptable.
- Documentation matches the delivered behavior.
- Known limitations, risks, and unverified assumptions are disclosed.
- The result can be understood, operated, and maintained without relying on its original author.
