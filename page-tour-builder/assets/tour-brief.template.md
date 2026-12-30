# Tour brief: {{page name}}

Status: DRAFT / CONFIRMED by {{name}} on {{date}}

## 1. Page
- Route or file: {{route / path}}
- Stack: {{framework}} · Existing tour tooling: {{none / library name}}
- Languages: {{French + English}} · Form of address (FR): {{vous / tu}}

## 2. Goals
**Primary goal (one only):** {{e.g. New users add their first client in their first session}}

Secondary goals (optional, max 2):
- {{…}}

**Non-goals:** {{e.g. Teach every feature. Replace documentation. Sell upgrades.}}

## 3. Audience
- Who: {{role, context}}
- Comfort with technology and reading: {{low / mixed / high}}
- Devices: {{phone / computer / both}}
- Connection and device constraints: {{e.g. slow connection, older phones}}

## 4. Success measures
- Main: {{goal action completed in first session}}
- Secondary: {{tour completion, skip rate by step, support requests}}
- Events sent to: {{analytics tool / none}} (no personal data)

## 5. Invariants (the tour must always respect these)
Defaults, keep unless the user explicitly removes one:
1. **Never trap the user.** Skip visible on every step, Esc closes, no step requires an action to continue.
2. **Never change the user's data.** Steps only open, focus or reveal. They never submit, delete, pay or send.
3. **Never interrupt.** No automatic start over an open dialog, typed input, an error, or a deep link to a task.
4. **Short.** The welcome tour has at most 4 steps. Mini-tours have at most 3. One idea per step.
5. **Plain language.** Sentences of 12 words or fewer, everyday words, every text in all supported languages.
6. **Accessible.** Phone and desktop, keyboard, screen reader, text at least 16 px, touch targets at least 44 px, no timers.
7. **Seen once, replayable always.** Automatic only on first visit; a visible Help button replays everything.
8. **Safe failure.** If a target is missing the step is skipped silently; the page never breaks.
9. **Light.** No dependencies, no remote files, no video.

Project-specific invariants:
- {{e.g. Never mention pricing}}
- {{e.g. Brand colour #…}}

## 6. Feature tiers (summary from feature-inventory.json)
| Tier | Count | Features |
|---|---|---|
| core (welcome tour) | {{n}} | {{names}} |
| help (mini-tours on demand) | {{n}} | {{names}} |
| skip (not mentioned) | {{n}} | {{names + reasons}} |

Sensitive features: {{decision}}

## 7. Tour outline (filled in Phase 4)
| # | Tour | Step | Target | Purpose (one line) | Covers |
|---|---|---|---|---|---|

## 8. Open questions
- {{…}}

## 9. Sign-off
- [ ] Goals and non-goals confirmed
- [ ] Invariants confirmed
- [ ] Tiers confirmed
