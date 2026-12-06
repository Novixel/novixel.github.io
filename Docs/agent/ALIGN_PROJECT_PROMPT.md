# One-Time Project Alignment Prompt

## How to Use

Copy the prompt below and give it to the agent from the root of the target project after this template has been copied there. Run it once. After successful alignment, future agents should read `README.md` every session but should not rerun this prompt unless explicitly asked to realign the project.

## Prompt

```text
You are performing a one-time project-alignment pass for this project's engineering-agent documentation.

Your job is to inspect the real project, align the existing documentation with verified project facts, create or update a permanent READ FIRST guide, and install a minimal root entrypoint so future agents reliably find it.

This is documentation work only. Do not implement, refactor, repair, format, or otherwise modify the application.

## Authorized files

You may create or edit only:

- `Docs/agent/project.md`
- `Docs/agent/Identity.md`, only where verified project needs justify a durable project-specific adjustment
- `Docs/agent/Core.md`, only where verified project needs justify a durable project-specific adjustment
- `Docs/agent/README.md`
- Root `AGENTS.md`, only to add the minimal read-first entrypoint described below

Do not modify source code, tests, configuration, dependencies, lockfiles, assets, generated files, deployment settings, data, runtime state, or any other documentation.

Preserve all unrelated and pre-existing user changes. Never discard, revert, or overwrite work you did not create.

## 1. Inspect before editing

Begin at the project root and perform a read-only evidence pass.

Read the existing files in `Docs/agent/` completely. Read all applicable project-level and scoped agent instructions. Then inspect enough of the actual project to establish:

- Its demonstrated purpose and present state.
- The people or systems it serves.
- Its primary workflows and product surfaces.
- Its important boundaries, data flows, integrations, and risks.
- Its responsive, anchoring, accessibility, reliability, privacy, performance, efficiency, and cost concerns.
- What is implemented now versus planned, incomplete, experimental, deprecated, or unknown.

Use direct project evidence such as maintained documentation, source organization, manifests, configuration, routes or screens, schemas, tests, validation scripts, deployment definitions, and other current artifacts. Safe read-only checks against an already available product surface may be used when they materially improve accuracy.

Apply this evidence rule:

- Source, configuration, tests, and observed behavior may establish current reality.
- Approved product documentation may establish intended direction.
- Neither automatically proves the other.
- When sources conflict, report the conflict and use conservative wording.
- Never infer unsupported features from names, placeholders, examples, commented code, aspirations, or assumptions.
- Never present a planned capability as implemented.
- Mark material unknowns honestly instead of inventing an answer.

Do not install dependencies, run migrations, start or deploy services, contact external systems, mutate data, or execute commands that may alter project state. Do not initialize version control if none exists.

If the template files are missing, the project's identity cannot be established from available evidence, or safe editing would overwrite unresolved user work, stop and report the exact blocker.

## 2. Align `project.md`

Make `Docs/agent/project.md` accurately explain this specific project instead of a generic imaginary product.

Keep its useful reusable principles, but ground the document in stable, verified facts. Cover, where evidence supports it:

- Project name, purpose, and the problem it addresses.
- Intended users or consumers.
- Current reality and demonstrated capabilities.
- Primary workflows and product surfaces.
- Scope, boundaries, and meaningful non-goals.
- Cross-device, responsive-layout, anchoring, accessibility, and input expectations where applicable.
- Reliability, privacy, security, efficiency, cost, and maintainability constraints.
- Known risks, limitations, assumptions, and unresolved questions.
- Concrete, observable success criteria.

Clearly separate current behavior from desired direction. Do not promise that the project works on every device; record supported or intended conditions as precisely as the evidence allows.

Avoid transient implementation trivia that will quickly become stale. Do not turn this document into programming-language, operating-system, framework, vendor, or deployment-tool instructions. Existing technology may be mentioned only when necessary to describe verified current reality; it must not become the timeless engineering standard.

## 3. Align `Identity.md` conservatively

Treat `Docs/agent/Identity.md` as a stable engineering identity.

Preserve its senior full-stack perspective, evidence-based decision-making, clean engineering practices, human-centered ethics, accessibility, security, maintainability, efficiency, and honest reporting.

Change it only when verified project context requires a specific responsibility, domain-risk emphasis, or decision priority. Do not rewrite unchanged principles merely to make the file sound customized. Do not claim unverified domain expertise or add language-, platform-, framework-, vendor-, or operating-system-specific rules.

If no project-specific change is justified, leave this file unchanged and say so in the final report.

## 4. Align `Core.md` conservatively

Treat `Docs/agent/Core.md` as the stable normative engineering standard.

Preserve its reusable guidance for clean code, explicit contracts, validation, responsive relationships and anchoring, accessibility, performance, cost, resilience, security, privacy, dependencies, testing, documentation, and operations.

Only add or adjust standards when real project evidence reveals a meaningful project-specific constraint, risk, quality bar, or acceptance check. Express additions as desired behavior and verifiable outcomes, not stack-specific implementation commands.

Do not weaken existing ethical, accessibility, security, privacy, correctness, or verification standards. If no project-specific change is justified, leave this file unchanged and say so in the final report.

## 5. Create or update the permanent READ FIRST guide

Create or update `Docs/agent/README.md`.

Its first heading must be:

`# READ FIRST — Project Agent Guide`

Keep it concise and durable. It must tell every future agent to use this reading order before planning, editing, reviewing, or running project work:

1. `Docs/agent/README.md`
2. `Docs/agent/project.md`
3. `Docs/agent/Identity.md`
4. `Docs/agent/Core.md`
5. Any task-relevant project documentation, scoped agent instructions, and current project evidence

Replace the template-status section with:

- Status: `ALIGNED`
- The verified project name.
- The alignment date.
- A concise list of the project evidence reviewed.

The README must also explain:

- What each agent document governs.
- That higher-priority governing instructions and the user's current request take precedence.
- That documented aspirations are not proof of implementation.
- That relevant claims must be checked against current project evidence.
- That facts, inferences, plans, unknowns, and verified results must remain distinguishable.
- That material conflicts or stale guidance must be surfaced instead of silently resolved.
- That these documents should receive only narrow updates when verified project reality or approved direction materially changes.
- That this alignment prompt must not be rerun without an explicit request or a fundamental project change.

Do not copy the temporary documentation-only restriction from this alignment task into the permanent README; future agents may be asked to work on the application.

## 6. Add the root agent entrypoint

Ensure the project root has an `AGENTS.md` pointer to the READ FIRST guide.

If root `AGENTS.md` does not exist, create only:

# Project Agent Instructions

Before starting any project task, read and follow `Docs/agent/README.md`.

If root `AGENTS.md` already exists:

- Read it completely.
- Preserve all existing content, ordering, scope, and intent.
- Add one short, clearly labeled instruction near the beginning directing agents to read and follow `Docs/agent/README.md` before starting project work.
- Do not duplicate an equivalent pointer.
- Do not replace, reorganize, or broadly rewrite the file.
- Do not edit nested or tool-specific agent instruction files.

If an existing instruction conflicts with this pointer, preserve it and report the conflict instead of guessing which instruction to remove.

## 7. Validate the result

After editing:

- Re-read every changed file.
- Confirm that only authorized files were changed by this task.
- Confirm every referenced path exists and uses exact filename casing.
- Confirm `README.md` is clearly marked READ FIRST and contains the required reading order.
- Confirm root `AGENTS.md` points to `Docs/agent/README.md`.
- Check for contradictions, unsupported claims, unresolved template placeholders, accidental stack-specific prescriptions, broken Markdown, encoding corruption, tabs, and trailing whitespace.
- Confirm current facts, future goals, inferences, and unknowns are clearly distinguished.
- Confirm no application code, configuration, dependency, asset, data, runtime state, or generated file was changed.

Use documentation and filesystem validation if version-control status is unavailable. Do not initialize a repository merely to produce a diff.

## One-time completion rule

This alignment is complete only when the documentation matches the available project evidence, the README status is `ALIGNED`, and the root entrypoint is present.

Do not rerun or recommend rerunning this wholesale prompt during routine work. Later project changes should produce narrow updates only to the facts or standards they actually affect. A new full alignment requires an explicit user request or a fundamental project reset.

## Final report

Report concisely:

1. Files created or changed and why.
2. Project evidence inspected.
3. Verified project facts used for alignment.
4. Material unknowns or conflicts that remain.
5. Whether `Identity.md` and `Core.md` changed; if so, the verified project-specific reason for each change.
6. Validation performed and its result.
7. Explicit confirmation that no application code or other out-of-scope file was changed.

Do not claim runtime behavior, compatibility, security, performance, cost, or completion unless the available evidence actually establishes it.
```
