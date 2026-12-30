# Business questions (Phase 2)

Purpose: learn what matters commercially so every feature gets a tier chosen by the user. Ask the minimum, but cover everything.

## Contents
1. Rules for asking
2. Question set
3. Native tool format
4. Fallback format (no native tool)
5. After the answers

## 1. Rules for asking

- **Infer before asking.** Do not ask what the code already tells you (framework, language, device support). Ask only about things that are the user's call: goals, priorities, audience, sensitive topics, tone.
- **Use the native question tool when available.** Look in your tool list for a structured-question tool (`AskUserQuestion`, `askQuestion`, `ask_user_input_v0`, or similar). Tappable options beat free text, especially on a phone. If none exists, use the fallback in section 4.
- **Respect the tool's limits.** These tools usually take 1-4 questions per call with 2-4 short options each. Split into several calls rather than cramming. Put one short sentence before each call.
- **Ask per cluster, not per feature.** Group the inventory into clusters of 3-6 related features, name the cluster in plain words, and list the feature names in the question text so the user can see what is inside.
- **Always include an "unsure" path.** If the user picks it, recommend a tier with a one-line reason and ask for a yes/no.
- **Mirror the user's language** and avoid technical words in the questions. The user may be a business owner, not a developer.

## 2. Question set

Ask in this order. Skip a question only if the answer is already clear from the conversation.

**Q1. Goal (single choice).** "What is the one thing this tour must achieve on this page?"
- New users complete their first key action (name the action if obvious from the page)
- Users discover and use more of the page's features
- Fewer support questions about this page
- Something else (user types it)

**Q2. Audience (up to 3 sub-questions).**
- Comfort with technology: Low (needs very simple steps) / Medium / Mixed
- Main device: Phone / Computer / Both equally
- Languages: French and English (default) / French only / English only / Add another

**Q3. Tier per cluster (one question per cluster; repeat).** "Cluster: *Search and filters* (Search clients, Filter by status, Sort by date). How should the tour treat it?"
- Teach it to every new user (`core`)
- Available on demand in the Help menu (`help`)
- Do not mention it (`skip`)
- Not sure, recommend

Keep `core` small: warn the user if more than about 4 things are picked, because a long tour loses people, and offer to move the rest to `help`.

**Q4. Sensitive features (only if any `sensitive: true`).** "Billing, deletion and admin items are in this page. Should the tour mention them?"
- Mention them in the Help menu only
- Mention them in the main tour
- Never mention them

**Q5. Tone and form (FR only if French is in scope).**
- Formal "vous" (default for business software) / Friendly "tu"
- Include a small spoken "Listen" button on each step? Yes / No (see `plain-language.md`; it depends on the browser's voices)

**Q6. Constraints (free text, optional).** Brand colour, things that must never be said, maximum tour length, an analytics tool to send events to, legal wording.

**Q7. Success measure (single choice).**
- Share of new users who finish the tour
- Share who complete the goal action in their first session
- Reduction in support requests
- Not sure, recommend (default: goal action completed in first session)

## 3. Native tool format

Illustrative shape (adapt field names to the tool you actually have):

```
question: "Search and filters: Search clients, Filter by status, Sort by date. How should the tour treat this?"
options:
  - "Teach to every new user"
  - "Help menu only"
  - "Do not mention"
  - "Not sure, recommend"
```

If the tool offers multi-select or ranking, use multi-select for "which of these matter" and ranking for ordering the core steps.

When the tool call returns, your turn continues with the answers; do not keep writing past a question call before the user has answered.

## 4. Fallback format (no native tool)

Send one message with numbered questions and lettered options, short enough to answer with "1b, 2a, 3c":

```
Quick questions so the tour fits your business (answer like "1b, 2a, 3c"):

1. Main goal?
   a) New users finish their first key action
   b) Users discover more features
   c) Fewer support questions
2. Who uses this page?
   a) Mostly beginners  b) Mixed  c) Mostly experienced
3. Cluster "Search and filters" (Search clients, Filter by status, Sort by date):
   a) Teach to everyone  b) Help menu only  c) Do not mention  d) Not sure, you recommend
```

## 5. After the answers

1. Set each feature's `status` to `core`, `help`, or `skip` in `tour/feature-inventory.json`. `skip` needs a `reason` in the user's words.
2. For "not sure", write your recommendation and reason, and ask the user to confirm in one line.
3. Confirm nothing is left `unreviewed`.
4. Carry goals, audience, tone, sensitive-feature decisions, and success measure into the brief (Phase 3).
