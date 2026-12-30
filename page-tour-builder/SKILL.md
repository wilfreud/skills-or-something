---
name: page-tour-builder
description: Build a guided tour (visite guidée, product tour, onboarding walkthrough, parcours d'accueil) for ONE page or screen of any web app or SaaS, from a full audit of its features through to working code. It inspects every feature on the page without exception, asks the user (with the agent's native question tool if available) which ones matter for the business, locks the goals and invariants in a written brief, then designs and builds a short, bilingual (French/English), plain-language tour that works for people who are not tech-savvy or who read with difficulty. Use this skill whenever the user mentions a tour, touring, guided tour, visite guidée, onboarding, walkthrough, tooltips, coach marks, "guide the user through this page", first-use help, feature discovery, adoption of a page, or wants new users to understand a screen, even if they never say the word "tour". Stack-agnostic and product-agnostic.
---

# Page Tour Builder

Turn one page of a web app into a short guided tour that a first-time user, including someone who reads slowly or is not comfortable with technology, can follow and finish.

The skill works in a fixed order because each step protects the next one: an incomplete audit produces a tour that skips real features; skipped business questions produce a tour about the wrong things; skipped invariants produce a tour that annoys people. Do not jump to coding.

Talk to the user in the language they write in. Tour copy is written in French and English by default (see Phase 5), whatever the conversation language.

## What you produce

All files go in a `tour/` folder at the project's convention (ask once if the project has an obvious place like `src/tour/` or `public/`):

```
tour/
├── feature-inventory.json   Phase 1-2: every feature found, with its business tier
├── tour-brief.md            Phase 3: goals, invariants, audience, metrics (signed off)
├── tour-spec.json           Phase 4-5: the tour content (steps, FR + EN copy)
└── tour-runtime.js          Phase 6: dependency-free player (or an adapter to the project's own library)
```

Plus small `data-tour="..."` attributes added to the page's source so steps can find their targets reliably.

## Bundled resources: read them when you reach the phase

| Phase | Read | Why |
|---|---|---|
| 1 Audit | `references/audit-checklist.md`, then run `scripts/scan_source.py` | Exhaustive list of where features hide |
| 2 Questions | `references/business-questions.md` | Question patterns that fit native question tools |
| 3 Brief | `assets/tour-brief.template.md` | Template with default invariants |
| 4 Design | `references/tour-principles.md` | Evidence and design rules |
| 5 Copy | `references/plain-language.md` | FR/EN simple-language rules and examples |
| 6 Build | `references/implementation.md`, `assets/tour-runtime.js`, `assets/tour-spec.template.json` | Schema, runtime API, framework notes |
| 7 Verify | `scripts/check_tour.py` | Automatic checks on copy, length, coverage |

## Phase 0: Scope

Settle these quickly, inferring from the project before asking:

1. **Which page?** Exactly one page or screen per run (route, URL, or component). If the user names several, do them one at a time, starting with the one that matters most for the business.
2. **Stack and existing tour tooling.** Look for Driver.js, Shepherd, Intro.js, React Joyride, Appcues, Userflow, Pendo, or `data-tour`/`data-intro` attributes. If one exists, build on it (Phase 6) instead of adding a second system.
3. **Languages.** Default is French + English. Check for an existing i18n setup and reuse its language codes.
4. **Who edits the code?** You are about to add `data-tour` attributes to the page source. Say so in one line and proceed unless the user objects.

## Phase 1: Exhaustive audit

The goal is a complete list of what a user can see or do on this page. "Without exception" is literal: at this stage, do not judge importance and do not drop anything, because you cannot know what the business cares about yet, and a feature you never listed cannot be rescued later.

Work from several angles, because each one catches what the others miss:

1. Read the page's source fully: the route/entry file, every child component it renders, and the handlers behind each control. Follow imports until the interactive leaves.
2. Run `python scripts/scan_source.py <page-dir-or-files> --out tour/scan.json` as a safety net. It flags buttons, links, forms, handlers, modals, tabs, shortcuts, permission gates, empty/error states, exports, payment words, and existing tour libraries. Compare its output with your reading; every scanner hit you did not list is a feature you missed.
3. If a browser or Playwright is available, run `scripts/inventory_dom.js` on the live page in each important state (see the checklist). This catches things only visible at runtime.
4. Walk the state matrix in `references/audit-checklist.md`: roles/permissions, empty vs filled data, loading, error, mobile vs desktop, hover-only and keyboard-only controls, modals and drawers, menus.

Record each feature in `tour/feature-inventory.json` with the schema in the checklist (id `F-001`…, name in the user's own plain words, where it lives, what it does, who sees it, and `status: "unreviewed"`). If you cannot tell what something does, write `"unknown"` and ask in Phase 2 rather than guessing.

Show the user a short summary (count by category, not the whole list) and offer the full list.

## Phase 2: Business qualification

You now know what exists. Only the user knows what matters commercially, so ask. Group features into clusters of 3-6 related items (for example "Search and filters", "Create and edit", "Export and share", "Settings") and ask per cluster, so that every feature is covered without 40 separate questions.

**Use the host agent's native structured-question tool when one exists.** Names vary by product (for example `AskUserQuestion`, `askQuestion`, `ask_user_input_v0`); check your tool list. These tools usually allow only a few questions with 2-4 options each, so plan batches. If none exists, ask the same questions in chat as short numbered lists with lettered options. `references/business-questions.md` has the exact question set and fallback format.

You need answers on four things:

- **Goal**: the one outcome the tour must produce (first key action, feature adoption, fewer support questions, conversion…).
- **Audience**: who they are, how comfortable with technology and reading, which devices, which languages.
- **Tier for every cluster**: `core` (taught automatically to every new user), `help` (available on demand in the Help menu), or `skip` (deliberately not mentioned, with a reason). When the user is unsure, propose a tier with a one-line reason based on what you saw, and let them confirm.
- **Sensitive features**: billing, deletion, admin, data export. Ask whether to mention them at all.

After the answers, update every feature's `status` to `core`, `help` or `skip` (with `reason`). Nothing may stay `unreviewed`. That is how "no exception" survives into the final tour.

## Phase 3: Brief (gate)

Fill `assets/tour-brief.template.md` into `tour/tour-brief.md`: goals, non-goals, audience, success metrics, invariants, tier summary, tone, constraints. The template pre-fills invariants that apply to nearly every tour (never trap the user, never change their data, never start over a modal, short, plain language, accessible, replayable). Keep them, add project-specific ones, and remove one only if the user explicitly says so.

Present the brief and **wait for the user's confirmation before designing**. Goals and invariants are the contract; every later decision is checked against them. Changes after this point go back through the brief.

## Phase 4: Design the tour

Read `references/tour-principles.md`. The decisions that matter most, and why:

- **Several tiny tours instead of one long one.** One short welcome tour (at most 4 steps) for the `core` tier, plus small on-demand mini-tours for the `help` tier, opened from a Help button. Completion drops sharply beyond four steps, and people who open a tour themselves finish it far more often than people who get it forced.
- **Every step points at the real interface** and, when safe, asks the user to do the thing (touch the button) rather than read about it.
- **Each step covers features by id** (`"covers": ["F-002"]`), so coverage can be checked mechanically.
- **Safe triggers.** First visit only, delayed slightly, and never over an open dialog, a half-filled form, or an error.

Write the step list as a short outline (target, one-line purpose, features covered) and show it to the user before writing copy.

## Phase 5: Write the copy

Read `references/plain-language.md`. The audience may read word by word, so:

- One idea per sentence, 12 words or fewer, 2 sentences at most per step, titles of 5 words or fewer.
- Everyday words, verbs first, active and positive. No jargon, idioms, or abbreviations.
- Every text exists in French and English, written separately in each language (not machine-flavoured translation).
- Pair words with an icon or emoji and point at the actual control. Button labels are 1-2 words.

Plain text only in the spec: no HTML, no markdown. The runtime renders it with `textContent`, which is also what keeps it safe.

## Phase 6: Build

Read `references/implementation.md`.

1. Add `data-tour="..."` attributes to the page source for each target. Choose stable, meaningful names (`add-client`, not `btn3`). This is a harmless, non-visual change; mention it in the summary.
2. Write `tour/tour-spec.json` from `assets/tour-spec.template.json`.
3. Copy `assets/tour-runtime.js` to `tour/`, or, if the project already has a tour library, map the spec onto it as described in the implementation notes.
4. Wire it up: load the runtime after the page is interactive and call `PageTour.init(spec)`. In React, Vue, Svelte, or Next.js do this after mount, on the client only.
5. Match the project's look by overriding the CSS variables (`--pt-accent`, etc.) instead of editing the runtime.

## Phase 7: Verify and hand off

1. Run `python scripts/check_tour.py tour/tour-spec.json --inventory tour/feature-inventory.json --src <page-source-dir>`. It checks sentence and step length, both languages present, jargon, that every `data-tour` target exists in the source, and that every `core` and `help` feature is covered by a step while no feature is left `unreviewed`. Fix every error; consider every warning.
2. If you can run the page, open it with `?tour=<id>` to force a tour and check each step on a narrow phone width and a desktop width, with the keyboard only, and in both languages.
3. Reread the brief's invariants one by one and confirm each holds. Say which you verified and which you could not.
4. Hand off with: what was built, the coverage summary (core / help / skip counts), the files changed (including the `data-tour` additions), how to replay or force a tour, which events are emitted for analytics and what to watch (start, step reached, skip, completion, then the real goal metric), and a suggestion to watch two or three real users try it.

## Principles behind the rules

- **Nothing is silently dropped.** Every feature ends in a tier chosen by a human, so the user can trust that the tour reflects their business and not only your guess.
- **The tour serves the user's goal, not the product's feature list.** If a step does not help someone get to their first success, cut it.
- **Never trap anyone.** Skip is visible on every step, Escape closes, steps never require an action to continue, and a missing target is skipped without breaking the page.
- **Never touch user data.** Action steps only open, focus, or reveal. They never submit, delete, pay, or send.
- **Simple is for everyone.** Writing for low-literacy readers also improves comprehension for fluent readers, so there is no trade-off to explain to stakeholders.
- **Stay light.** Short steps, no video, no external requests, so it works on slow connections and low-end phones.
