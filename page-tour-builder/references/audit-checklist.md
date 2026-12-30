# Audit checklist: finding every feature on a page

The audit is exhaustive on purpose. A feature missing from the inventory can never be placed in a tier, so it can never reach the user. List first, judge later (Phase 2).

## Contents
1. Method
2. Where features hide
3. State matrix
4. What counts as a "feature"
5. Inventory schema
6. Completeness check before moving on

## 1. Method

1. **Locate the page.** Find the route/URL, its entry component or template, and its layout wrapper (shared header, sidebar, footer also belong to what the user sees on this page, but list them as `scope: "shared"` so they can be tiered separately).
2. **Read, don't skim.** Open every component the page renders, then the handlers behind each control. A button's label may not match what its handler does.
3. **Run the scanner** `python scripts/scan_source.py <paths> --out tour/scan.json`. Use it as a second pair of eyes: for each hit, check that you have a matching inventory entry. Remember it is regex-based. File-based routing, dynamic components, and code generated at runtime can slip past it.
4. **Observe the live page if you can** with `scripts/inventory_dom.js` (paste into the browser console or run via Playwright `page.evaluate`). Repeat for each state in section 3.
5. **Ask when unsure.** If something's purpose is unclear, record `"what": "unknown"` and put it in the Phase 2 questions.

## 2. Where features hide

Go through each line. Most missed features live in the second half of this list.

**Always visible**
- Navigation: menu items, breadcrumbs, tabs, back/forward, logo link
- Primary and secondary buttons, icon-only buttons (read their `aria-label` or tooltip)
- Links, including those that look like text
- Forms: every field, required/optional markers, validation hints, submit, reset, autosave
- Search, filters, sort, pagination, "load more", infinite scroll
- Tables and lists: row actions, bulk select, inline edit, column toggles, resize
- Cards and widgets: each has its own actions
- Status badges, counters, notifications bell, progress indicators

**Behind an interaction**
- Modals, dialogs, drawers, side panels, bottom sheets, popovers
- Dropdowns, kebab/"more" menus, context menus (right-click, long-press)
- Accordions, collapsible sections, "show more"
- Tabs and step wizards (each tab/step is its own surface)
- Hover-only controls (row actions that appear on hover) and focus-only hints
- Drag and drop, reorder, resize, file drop zones
- Keyboard shortcuts and command palettes
- Toasts and confirmation prompts

**Behind a condition**
- Role or permission gates (admin, owner, staff, viewer)
- Plan or feature-flag gates (upgrade prompts, locked features)
- Data-dependent UI: empty state, first-use state, filled state, long lists, no search results
- Loading skeletons, error states, offline states, retry actions
- Responsive differences: controls that exist only on mobile or only on desktop
- Language or region-specific content

**Outputs and side effects**
- Export, download, print, share (links, WhatsApp, email, SMS)
- Import, upload, camera/microphone, geolocation
- Payments, invoices, subscriptions, billing
- Notifications, reminders, integrations, webhooks surfaced in the UI
- Deletion, archive, restore, undo

**Meta**
- Help links, chat widgets, feedback buttons, language switcher, theme toggle
- Existing onboarding: banners, checklists, tooltips, `data-tour`/`data-intro`, third-party tour libraries

## 3. State matrix

Do not audit only the default view. At minimum cover:

| Dimension | Values to cover |
|---|---|
| Role | every role that can open the page |
| Data | empty (new account), few items, many items |
| Status | loading, success, error, offline |
| Viewport | phone width (about 360px) and desktop |
| Input | pointer, touch, keyboard-only |

If you cannot run the page, derive the states from the code (conditionals, role checks, empty-state branches) and say in the summary that the runtime pass was not done.

## 4. What counts as a "feature"

A feature is anything a user can **do, learn, or decide** on this page, written as an action in the user's words:

- Good: "Search clients by name", "Download an invoice as PDF", "See which orders are late"
- Not good: "SearchBar component", "Button primary"

If one control does two things (a split button), list two features. If two controls do the same thing, list one feature and note both locations.

## 5. Inventory schema

`tour/feature-inventory.json` is a JSON array. One object per feature:

```json
{
  "id": "F-001",
  "name": "Add a new client",
  "category": "create",
  "where": "Header, button 'New client' (src/pages/Clients.tsx:42)",
  "selector_hint": "[data-tour=\"add-client\"]",
  "what": "Opens the client form in a side panel",
  "roles": ["owner", "staff"],
  "states": ["always"],
  "scope": "page",
  "sensitive": false,
  "status": "unreviewed",
  "reason": ""
}
```

- `category`: one of `navigate`, `create`, `edit`, `search-filter`, `view`, `export-share`, `payment`, `settings`, `admin`, `help`, `other`.
- `scope`: `page` or `shared` (layout elements shared with other pages).
- `sensitive`: true for payment, deletion, admin, data export, anything with legal or financial consequences.
- `status`: starts as `unreviewed`; Phase 2 sets it to `core`, `help`, or `skip`. A `skip` needs a non-empty `reason`.
- Use `"what": "unknown"` when you cannot tell; it becomes a Phase 2 question.

## 6. Completeness check before moving on

- [ ] Every scanner hit maps to an inventory entry (or is clearly decorative or duplicate)
- [ ] Every modal, drawer, menu, and tab content was opened and listed
- [ ] Every role-gated control is listed with its `roles`
- [ ] Empty, loading, and error states are listed
- [ ] Mobile-only and hover-only controls are listed
- [ ] Shared layout elements are listed with `scope: "shared"`
- [ ] Nothing is dropped for being "obvious", "minor" or "technical"
