# Implementation notes (Phase 6)

## Contents
1. Selectors: `data-tour` attributes
2. Spec schema
3. Runtime API
4. Wiring by stack
5. If the project already has a tour library
6. Styling and theming
7. Analytics and persistence
8. Security and CSP
9. QA checklist
10. Removing or updating a tour

## 1. Selectors: `data-tour` attributes

Targets must survive redesigns, so do not select by CSS class, position, or generated ids. Add a dedicated attribute to the element the step is about:

```html
<button data-tour="add-client">New client</button>
```

Rules:
- Name by purpose, kebab-case, unique on the page: `add-client`, `search`, `download-invoice`, `help`.
- Put it on the real control the user will touch, not a wrapper larger than it (the highlight follows the element's box).
- In JSX/Vue/Svelte, keep it as a plain attribute: `data-tour="search"`. If a component library swallows unknown props, pass it through `inputProps`/`slotProps` or wrap the control.
- Do not add one to anything inside a repeated row unless you target the first row only (`[data-tour="row-menu"]` on `index === 0`).
- The attribute has no visual or behavioural effect. Mention these additions in the hand-off.

The "Help" step target needs a stable element too: if you use the runtime's built-in Help button you can point a step at `.pt-launch`; otherwise give your own help button `data-tour="help"`.

## 2. Spec schema (`tour-spec.json`)

```jsonc
{
  "version": 1,
  "languages": ["fr", "en"],          // first-use order for the language switch
  "defaultLang": "fr",
  "ui": { "fr": { "next": "Suivant" } },  // optional overrides of built-in labels (next, back, skip, done, close, help, listen, step, tap, click, lang)
  "tours": [
    {
      "id": "welcome",                // unique
      "version": 1,                   // bump to show again to people who finished it
      "icon": "👋",                   // shown in the Help menu
      "title": { "fr": "…", "en": "…" },
      "menu": true,                   // false hides it from the Help menu
      "trigger": { "type": "first-visit", "delayMs": 800, "when": "[data-tour=\"x\"]" },   // or { "type": "manual" }
      "steps": [
        {
          "id": "welcome-add",        // unique across the spec
          "type": "modal",            // optional: centred card, no target
          "target": "[data-tour=\"add-client\"]",
          "placement": "auto",        // auto | top | bottom | left | right
          "icon": "➕",
          "title": { "fr": "Ajouter", "en": "Add" },
          "body":  { "fr": "{tap} ici pour ajouter un client.", "en": "{tap} here to add a client." },
          "action": "click",          // optional: advances when the user clicks the target; Next still works
          "waitMs": 2500,             // optional: how long to wait for a late-rendering target
          "covers": ["F-001"]         // feature ids from feature-inventory.json
        }
      ]
    }
  ]
}
```

Notes:
- `{tap}` becomes "Touchez/Tap" on touch screens and "Cliquez/Click" otherwise.
- A step whose target is missing or hidden after `waitMs` is skipped and an event `step_missing` is emitted. The page never breaks.
- Keys starting with `_` are ignored by tools, so you may add notes.

## 3. Runtime API

```js
var tour = PageTour.init(spec, {
  onEvent: function (e) { /* e.type, e.tourId, e.stepId, e.index, e.lang */ },
  lang: 'fr',          // optional; otherwise stored choice, <html lang>, browser language, spec.defaultLang
  launcher: true,      // false to hide the built-in Help button and open tours from your own UI via tour.start(id)
  speech: false,       // true adds a "Listen" button (browser speech synthesis, optional)
  autoStart: true,     // false disables the automatic first-visit tour
  nonce: undefined     // CSP nonce for the injected <style>
});
tour.start('welcome');   // also: stop(), next(), back(), setLang('en'), getLang(), openHelp(), destroy()
```

Force a tour for QA or support: open the page with `?tour=welcome`.

Events: `tour_started`, `step_viewed`, `step_missing`, `tour_completed`, `tour_skipped` (closing with × or Esc counts as skipped).

The runtime is one file, no dependencies. Load it after the DOM exists, with `defer` or at the end of `<body>`.

## 4. Wiring by stack

**Plain HTML / server-rendered (PHP, Rails, Django, Laravel…)**
```html
<script src="/tour/tour-runtime.js" defer></script>
<script defer>
  document.addEventListener('DOMContentLoaded', function () {
    fetch('/tour/tour-spec.json').then(function (r) { return r.json(); })
      .then(function (spec) { PageTour.init(spec, { onEvent: window.trackTourEvent }); });
  });
</script>
```
Or inline the spec as a JS object to save a request.

**React / Next.js**
- Run on the client only, after mount, once:
```jsx
import { useEffect } from 'react';
import spec from '../tour/tour-spec.json';
import PageTour from '../tour/tour-runtime.js';

export function usePageTour() {
  useEffect(() => {
    const t = PageTour.init(spec, { onEvent: (e) => window.analytics?.track?.('tour_' + e.type, e) });
    return () => t.destroy();
  }, []);
}
```
- In Next.js App Router add `'use client'` to the component that calls the hook. Never call `PageTour.init` during server rendering (it needs `document`).
- Data loaded asynchronously: the runtime waits for each target (`waitMs`), and for the first-visit trigger set `"when"` to a selector that only exists once data has rendered.

**Vue / Nuxt**: call `init` in `onMounted`, `destroy` in `onBeforeUnmount`; in Nuxt wrap in `<ClientOnly>` or `if (process.client)`.

**Svelte / SvelteKit**: `onMount(() => { const t = PageTour.init(spec); return () => t.destroy(); })`.

**Angular**: in `ngAfterViewInit`, guarded by `isPlatformBrowser`; call `destroy()` in `ngOnDestroy`.

**Single-page apps with several routes**: init the tour only on the audited page's component and destroy it on leave. Spec `id`s are stored per tour, so other pages' tours stay independent.

## 5. If the project already has a tour library

Reuse it instead of adding a second system, and keep `tour-spec.json` as the source of truth for the content (so the checker and coverage still work). Write a thin adapter that reads the spec and builds the library's steps:

| Spec field | Driver.js | Shepherd | Intro.js | React Joyride |
|---|---|---|---|---|
| `target` | `element` | `attachTo.element` | `element` | `target` |
| `title` / `body` | `popover.title` / `popover.description` | `title` / `text` | `title` / `intro` | `title` / `content` |
| `placement` | `popover.side` | `attachTo.on` | `position` | `placement` |
| progress text | `showProgress`, `progressText` | step counts in text | `showProgress` | `showProgress` |

Then carry over the invariants: visible skip, no required action, safe failure on missing targets, first-visit persistence, replay from a Help button, plain text copy, FR/EN selection, and the events listed above. Check each library's accessibility options (focus handling, keyboard) and enable them.

Hosted tools (Appcues, Userflow, Pendo, Chameleon): the same content rules apply; give the content to the tool's editor or API and keep the spec as documentation.

## 6. Styling and theming

Override variables instead of editing the runtime:

```css
.pt-root { --pt-accent: #b4234a; --pt-radius: 14px; }
```

Keep the accent at 4.5:1 contrast against white (text on buttons). Keep text at 16 px or more. Do not hide the Skip control or shrink touch targets below 44 px.

The built-in Help button sits bottom-right. If it covers something important on small screens, move it with CSS on `.pt-launch-wrap` (for example `left:16px; right:auto`).

## 7. Analytics and persistence

- Pass `onEvent` and forward to the project's analytics. Send ids and language only, no personal data.
- By default "seen" is stored in `localStorage` under `pagetour:<tourId>:v<version>`, guarded against blocked storage. For accounts, also save a flag server-side from `onEvent` (`tour_completed` / `tour_skipped`) and skip `autoStart` when the server says it was seen: pass `autoStart: false` and call `tour.start('welcome')` yourself.

## 8. Security and CSP

- Copy is inserted with `textContent`; do not change this to `innerHTML`.
- The runtime injects one `<style>`. With a strict CSP, pass `nonce`, or paste the CSS block into the site's stylesheet and keep the injected one harmless.
- No network requests are made by the runtime.

## 9. QA checklist

- [ ] Open the page with `?tour=<id>` for each tour; walk every step forward and back
- [ ] Phone width (about 360 px): card is a bottom sheet, target stays visible, buttons are easy to hit
- [ ] Desktop: card does not cover its target
- [ ] Keyboard only: Tab cycles inside the card, Esc closes, arrows move, focus returns afterwards
- [ ] Both languages; language switch works mid-tour
- [ ] Skip on step 1 and on the last step; reload: tour does not return; Help menu replays it
- [ ] Remove a `data-tour` target temporarily: the step is skipped, the page works
- [ ] A dialog open or text being typed: the tour does not auto-start
- [ ] Private/blocked storage: nothing throws
- [ ] `scripts/check_tour.py` passes with no errors

## 10. Removing or updating a tour

- To show an updated tour again to everyone, bump that tour's `version`.
- To remove it: delete the script include and `init` call, then the `tour/` folder; the `data-tour` attributes are harmless and may stay. Stored flags in `localStorage` can be left.
