# Tour design principles

## Contents
1. Evidence base (and how much to trust it)
2. Architecture: welcome tour + mini-tours + Help button
3. Designing a step
4. Triggers and interruption rules
5. Persistence, versions, replay
6. Mobile
7. Accessibility
8. Extra care for low-literacy and low-tech users
9. Measurement
10. Anti-patterns

## 1. Evidence base

These findings shaped the rules. Vendor data is useful but self-selected (it comes from tours people chose to build), so use the direction, not the exact numbers.

**Chameleon benchmark reports (vendor data from millions of tour interactions; figures vary by year)**
- Completion falls steeply after four steps. In the 2024 report, five-step tours dropped to roughly a fifth completed, and longer ones tailed off further. Earlier reports show the same cliff (three steps performed best).
- Tours that users start themselves (from a checklist or launcher) complete about twice as often as tours pushed at them.
- Progress indicators raised completion and lowered dismissal in the earlier report.
- Average step is about 23 words; their advice is to stay far shorter overall. Adding video slightly lowered completion.
- A small share of people who snooze a tour come back and finish it, so offering "Later" recovers some users.

**Nielsen Norman Group on lower-literacy users**
- Lower-literacy users tend to read word by word and do not scan, so text that works for scanners can be missed or skipped.
- They struggle with forms, long blocks of text, search, and scrolling.
- Recommended: very simple pages, a single column, important content up front, and plain text at a low reading grade (NN/g suggests about 6th grade for this audience, 8th for the general public).
- Rewriting for this audience also helped higher-literacy users in their comparison, so the work is not wasted on anyone.

**FALC (Facile à lire et à comprendre), European easy-read rules**
- Short sentences with one idea each (commonly 10-15 words at most), simple common words, active and positive wording.
- Large clear sans-serif type (Arial/Verdana style, about 14 pt or larger), good contrast, generous spacing, lowercase text, and pictograms or images that support the text.
- Rules were developed with people with intellectual disabilities and are widely used for public information; they transfer well to interface text.

Sources to cite if asked: NN/g, "Lower-Literacy Users: Writing for a Broad Consumer Audience"; Chameleon Benchmark Reports (2019-2024); UNAPEI / Inclusion Europe, "L'information pour tous: règles européennes pour une information facile à lire et à comprendre".

## 2. Architecture

Prefer many small things over one big thing:

1. **Welcome tour** (`trigger: first-visit`): 3-4 steps maximum covering only `core` features. Opens with an optional centered welcome card (counts as a step) or goes straight to the first control.
2. **Mini-tours** (`trigger: manual`): 1-3 steps each, one per `help` cluster, opened from the Help button. People who ask for help are motivated, so these can be a bit more detailed.
3. **Help button**: a persistent, labelled button ("Aide" / "Help", with a "?" icon) that lists the mini-tours and replays the welcome tour. This is the escape hatch for everyone who skipped.

If `core` has more than four features, either merge steps that point at the same area, or move the least valuable ones to `help`. Do not lengthen the welcome tour.

## 3. Designing a step

- **One idea, one target, one sentence of instruction.** If a step needs "and", it is two steps or one too many.
- **Start from the user's outcome.** "Add a client in 10 seconds" beats "This is the client form".
- **Point at the real control.** A highlighted button with a short instruction beats a screenshot or a paragraph.
- **Let them do it when it is safe.** `action: "click"` on harmless controls (open a panel, focus a field) builds understanding. The step must still have a Next button, because requiring the action would trap people.
- **Never perform or require irreversible actions** (submit, delete, pay, send, invite).
- **Order by what a newcomer does first**, not by screen position.
- **End on the user's next move**, for example "Now add your first client", not on a recap.
- **No filler**: no "Welcome to the amazing new dashboard" slide unless it contains the next action.

## 4. Triggers and interruption rules

- Auto-start only on the first visit to the page, after a short delay (about 800 ms) once the first target exists.
- Do not auto-start when: a dialog is open, a form has input, an error is showing, the page is still loading, or the user arrived with a deep link to a specific task.
- Never start two tours at once. Never restart after "Skip" unless the user asks or the tour's `version` changed meaningfully.
- Offer "Later" when it fits the audience; it recovers users who were busy.
- Provide `?tour=<id>` to force a tour for QA and support.

## 5. Persistence, versions, replay

- Store only a small flag per tour and version (done or skipped), in `localStorage` guarded with try/catch (it can be unavailable in private modes or with blocked storage). If storage fails, the tour should behave as "not seen" without breaking.
- Bump the tour's `version` when the content changes enough that returning users would benefit.
- If the app has accounts, prefer saving the flag server-side so it follows the user across devices (the runtime exposes `onEvent` for that).
- Always allow replay from the Help button.

## 6. Mobile

- At narrow widths the card becomes a bottom sheet so it never hides the highlighted control; the runtime scrolls the target into the visible area above the sheet.
- Use "Touch/Tap" wording on touch devices and "Click" on pointer devices (the `{tap}` token handles this).
- Buttons at least 44 px tall, text at least 16-18 px, no hover-dependent behaviour.

## 7. Accessibility

- The card is a labelled dialog and receives focus on each step; focus returns to where it was when the tour ends.
- Full keyboard use: Tab cycles within the card, Esc closes, arrows move between steps (not while typing in a field).
- Do not rely on colour alone; keep contrast at 4.5:1 or better for text.
- Respect `prefers-reduced-motion` (the runtime uses no motion in that case).
- Never auto-advance on a timer; people read at different speeds.
- Do not trap focus in a way that blocks Skip or Close.

## 8. Extra care for low-literacy and low-tech users

- **Words plus pictures.** Every step has an icon or emoji that matches the control; highlighted target plus short text beats text alone.
- **Very short text** (see `plain-language.md`); no walls of text, no tooltips that disappear on their own.
- **Optional listen button.** If enabled, the browser's built-in speech reads the step aloud. Quality depends on the device's installed voices, so make it optional and never the only way to get the message.
- **Visible, forgiving controls.** A big Skip, a big Back, and a clear "Step 2 of 4".
- **No time pressure, no surprises.** Nothing moves or closes by itself.
- **Light on data.** No video or remote assets; the runtime is a single small file with no dependencies.
- **Test with a real person** from the audience when possible, even 3 people. Watch silently and note where they hesitate.

## 9. Measurement

The runtime emits events through `onEvent`: `tour_started`, `step_viewed`, `step_missing`, `tour_completed`, `tour_skipped`. Send them to the project's analytics if any, with no personal data.

Read them in this order:
1. Did the **goal** from the brief improve (for example first key action completed in the first session)? This is the result that matters.
2. Where do people leave? A step with many skips should be shortened or removed.
3. How often is `step_missing` fired? It means a target changed; fix the `data-tour` attribute.
4. Completion rate comes last: a short tour that is completed but does not move the goal still fails.

## 10. Anti-patterns

- A long first-run tour listing every feature
- Tour forced on every visit, or restarting after the user skipped
- Skip hidden, tiny, or labelled in a confusing way
- Requiring a click to continue
- Generic copy ("This is your dashboard") instead of outcomes
- Targets chosen by fragile CSS classes or positions
- Covering the control the step is about
- Jargon, idioms, humour, and long sentences
- Auto-advancing steps; videos; remote fonts and scripts
