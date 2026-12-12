---
name: kimen-components
description: >-
  Build ordinary web pages and apps with the Kimen component library
  (`ki-*` web components, `@kimen/elements`, `@kimen/tokens`, `--ki-*` design
  tokens). Use it whenever code adds, configures, themes or debugs a `ki-*`
  element in an application: installing and registering components, loading
  the token stylesheets, picking the right component for a job, forms and
  events, React/Vue/Angular integration, theming and dark mode. Not for
  authoring new `ki-*` components inside the Kimen repository itself (that is
  the `frontend-best-practices` skill there), and not for agent-generated UI
  specs (use `kimen-genui`).
---

# Using Kimen components in an application

Kimen is a library of standards-based web components (`<ki-button>`,
`<ki-card>`, `<ki-input>`, …) whose every visual value comes from `--ki-*`
design tokens. They are plain custom elements: HTML in, DOM events out, in
any framework or none.

## Read the installed contracts first

Start with `node_modules/@kimen/elements/llms.txt` and read
`node_modules/@kimen/elements/llms/<tag>.md` for each tag you use. These
contracts match the installed package version and take precedence over this
skill, its examples, and remembered APIs. Follow the contract's **When to
use** and **When not to use** guidance and verify names there.

This skill ships in the Kimen plugin, which releases with the packages at one
version. Compare `version` in `node_modules/@kimen/elements/package.json` with
the plugin manifest two folders above this skill (`.claude-plugin/plugin.json`).
When the package is newer, the skill may not know its newest components: tell
the user to update the plugin (`claude plugin marketplace update kimen`, then
`claude plugin update kimen@kimen`) and rely on the installed contracts.

For structured data, read `node_modules/@kimen/elements/generated/custom-elements.json`.
Before the package is installed, use the Kimen MCP tools
`kimen_list_components` and `kimen_describe_component` or the
[online index](https://kimen.dev/llms.txt), and verify against the installed
contracts before wiring the UI.

## Install and load

Install both packages from npm with the project's package manager:

```sh
pnpm add @kimen/elements @kimen/tokens   # or: npm install @kimen/elements @kimen/tokens
```

Every `@kimen/*` package is on npm, and they release together at one
version: install the ones you use at the same version. Kimen is pre-1.0, so
expect breaking changes between minor versions. Only to try a change that is
not released yet, link it from a repository build; see
`references/install-from-source.md`.

With a bundler that handles CSS imports, put the token imports and direct
registrations for the tags you use in one module:

```ts
// src/kimen.ts
import '@kimen/tokens/css/core';
import '@kimen/tokens/css/base';
import '@kimen/tokens/css/ki-button';
import '@kimen/tokens/css/ki-input';
import { defineCustomElement as defineKiButton } from '@kimen/elements/ki-button';
import { defineCustomElement as defineKiInput } from '@kimen/elements/ki-input';

defineKiButton();
defineKiInput();
```

Import that module once from the app's client entry point:

```ts
// src/main.ts
import './kimen';
```

For tags discovered at runtime, use the full sheet and replace direct
registrations with the lazy loader, which defines each tag when it first
appears:

```ts
import { defineCustomElements } from '@kimen/elements/loader';

defineCustomElements();
```

- The token stylesheets are not optional styling: without them the
  components have no appearance. Load them once, before the components
  paint.
- **One token sheet per tag.** The core carries every token but the
  component ones. Each `ki-*` tag the page uses needs its own sheet, named
  like the element import (`@kimen/tokens/css/ki-button` beside
  `@kimen/elements/ki-button`). A tag's sheet already carries the tokens of
  the components that tag renders, so you never add sheets for those; you
  add one for every `ki-*` tag your own markup uses, slotted ones included
  (`ki-tab` and `ki-tab-panel` inside `ki-tabs`). A tag without its sheet
  paints silently wrong.
- `import '@kimen/tokens/css'` replaces the core and tag sheets with one
  stylesheet for every tag, at the cost of downloading CSS for unused tags.
  Load root or theme-root overrides after the token stylesheets.
- Registration is client-side. In server-rendered pages the tags arrive as
  markup and upgrade when the registration code runs. Until then an
  unregistered tag is an inline box, so the labels of group items run
  together (`DayWeekMonth`): load `@kimen/tokens/css/base`, which lays out
  segments, radios, checkboxes, options and menu, list, tab, tree, step,
  timeline, sidebar and mobile-nav items one per line until their tags
  register.
- Icons are per-glyph imports of Lucide names:
  `import '@kimen/elements/icons/triangle-alert';` then
  `<ki-icon name="triangle-alert"></ki-icon>`. A name that was not imported
  draws nothing, and an icon draws as soon as its glyph registers, even after
  it rendered. The lazy loader (`@kimen/elements/loader`) imports the glyphs
  named by `ki-icon[name]` and `[icon-name]` attributes on its own, so a page
  that uses it needs no per-glyph import; set the name as an attribute, not a
  property. A bundler does not follow that import: a bundled app keeps the
  explicit imports.
- Components register the glyphs they draw themselves (the close `x`, the
  chevrons, `plus` and `minus`): import only the names your own `ki-icon`
  elements use.

## Choosing components

- Prefer native HTML for what HTML already does well (headings, paragraphs,
  links inside prose, tables of plain text) and Kimen for behaviour and
  consistent styling: buttons, form controls, dialogs, tabs, menus, alerts,
  toasts, cards, layout stacks (`ki-stack`, `ki-grid`).
- Use one primary action per view. For navigation that works without JavaScript,
  author a native `<a href>` in the HTML. Use it directly in prose or put it
  inside `ki-link`, and use native anchors in the default and `brand` slots of
  `ki-top-nav`. For a navigation CTA, use
  `<a href="/docs" data-ki-button="primary">Read the docs</a>`. Load
  `@kimen/tokens/css/anchor-button` with `css/core` and `css/ki-button`, or with
  the full token sheet. URL props such as `href` on `ki-button` and `ki-link`
  create links after registration. Use `loading` while a `ki-button` action is
  in progress.
- Status and feedback: inline persistent message → `ki-alert`; transient
  confirmation → `ki-toast` in one `ki-toaster` per page; short status text
  on an entity → `ki-badge`; progress of a task → `ki-progress`.
- Overlays: `ki-dialog` (open it declaratively from a `ki-button` with
  `commandfor`/`command="show-modal"`), `ki-popover`, `ki-menu`, `ki-tooltip`
  (only for a hint that is also discoverable elsewhere).
- When two components seem to fit, read both contracts' when-not-to-use
  sections; they name the boundary.

## Forms and events

- Form controls (`ki-input`, `ki-textarea`, `ki-select`, `ki-checkbox`,
  `ki-radio-group`, `ki-switch`, …) are form-associated: give them a `name`
  inside a native `<form>` and they submit, reset and validate like native
  controls. No framework binding is needed.
- Listen to `input` and `change` exactly as on native controls (Kimen
  re-dispatches `change` across the shadow boundary). Component
  notifications are `ki-*` CustomEvents with a typed `detail`, such as
  `ki-change` on `ki-tabs` or `ki-close` on `ki-dialog`; the contract lists
  each event and its detail.
- Every control needs an accessible name: its `label` attribute or slotted
  text, as the contract specifies. Do not add `role` or `aria-*` that
  duplicate what the component already exposes.
- When a question is already written on the page, name `ki-radio-group` or
  `ki-checkbox-group` from it with the host's `aria-labelledby` and omit
  `label`. To keep a `label` as the name but not show it, use `label-hidden`;
  never hide it with `::part()` and a clip, which leaves it in reading order.

## Frameworks

- **React 19**: use the tags directly. Props that match element properties
  are set as properties; events bind as `on` + the exact event name
  (`onki-dismiss`, `onki-close`). Declare the tags in `JSX.IntrinsicElements`
  for types (the element interfaces are exported from each subpath).
- **Vue 3**: set `compilerOptions.isCustomElement: (tag) => tag.startsWith('ki-')`
  in the Vue plugin, then bind with `:prop` and `@event` (`@ki-close`).
- **Angular**: prefer `@kimen/angular`, whose wrappers type every input and
  output. Bare tags need `CUSTOM_ELEMENTS_SCHEMA`, which turns off property
  checks even under `strictTemplates`; with it, bind `[prop]` and `(event)`.
- Generated wrappers add typed props and each framework's form idiom, and
  importing a wrapper component registers its element. Install one with the
  tokens, for example `pnpm add @kimen/react @kimen/tokens`: `@kimen/react`
  (peers `react` and `react-dom` `^18 || ^19`), `@kimen/vue` (`vue >=3.4.38`),
  `@kimen/angular` (`@angular/core` and `@angular/forms` `^22.0.0`, `rxjs
  ^7.8.0`). Each depends on `@kimen/elements` at its own version. The plain
  tags always work without them.

## Theming

Customise in this order and stop at the first that works:

1. **Tokens.** Reassign semantic `--ki-*` custom properties (for example
   `--ki-surface-s0`, `--ki-text-high-em`) on `:root`, or for a region on an
   element that carries `data-ki-theme`. Only the root and theme roots
   recompute the tokens that alias the one you set: on a plain element the
   change reaches what reads it directly, not component tokens such as
   `--ki-button-*`. On a page with its own theme, a region repeats that
   theme's name (`<section data-ki-theme="acme" class="sheet">`, the `.sheet`
   rule after the theme rule); another name makes the region another theme,
   starting from Kimen's defaults. Component tokens
   (`--ki-button-md-radius`) also work on a single element. Never style
   component internals.
2. **Parts.** `ki-button::part(…)` for the parts a contract lists.
3. **Slots.** Put your own markup in the slots a contract lists.

A theme is a complete restyle. It may redefine palette ramps (`gray`,
`dark`, `brand`, `danger`, `success`, `warning` and `info`) and semantic
tokens on `:root` or `[data-ki-theme='name']`. The theme author is responsible
for contrast. An application using an existing theme reassigns semantic and
component tokens and leaves the palette alone. Kimen's shipped themes share
one set of primitives and Kimen checks their contrast in CI. Your theme can
choose its own primitive values. Translucent variants defined as mixes follow
their ramp step. See
[Build your own theme](https://kimen.dev/docs/guides/theming/#build-your-own-theme).

Preference modes (more contrast, reduced transparency) apply to every theme. A
theme that wants its own value under a mode sets the mode token,
`--ki-<mode>-<token>` such as `--ki-contrast-more-outline-control` (the
*Preference modes* table of the Tokens reference in Kimen's Storybook lists
them), never the token itself under the mode's media query. A theme never
declares `color-scheme` with attribute specificity or more: that overrides
`data-ki-color-scheme` and breaks a light/dark toggle.

Never use `!important`, `/deep/`-style piercing or inline styles to fight a
component; if you need them, the component is missing a token or part, so
report it instead. Colour scheme follows the OS; force it with
`data-ki-color-scheme="light|dark"` on `<html>`. The Material 3 reference
theme is `import '@kimen/tokens/css/material3'` plus
`<html data-ki-theme="material3">`. In your own CSS around components use
logical properties (`margin-inline`, `padding-block`) so layouts mirror in
right-to-left languages.

Give dimensions a unit, even zero (`0px`), and use keywords such as `auto`
where supported. Components use tokens in calculations such as `calc(8px -
var(--ki-button-label-padding-inline))`. Setting that token to `0` drops the
label-to-icon gap because the subtraction requires a length.

For choice cards use `--ki-button-inline-size`, `--ki-button-justify-content`,
`--ki-button-text-align` and the outline state tokens. For a header that
keeps its links visible on phones, use `collapse-at="none"`.
See [theming recipes](references/theming-recipes.md) for markup and tokens
for both patterns, a switch settings row and headerless Gherkin.

### Theme checker

Run `npx @kimen/tokens check-theme theme.css` with the version your app uses.
If the package is installed, you can also run `kimen-tokens check-theme theme.css`.
Add `--json` for structured findings or send the CSS text to the MCP tool
`check_theme`. The checker reserves `unread-token` warnings for component
tokens that Kimen neither reads nor aliases. Measure contrast in the browser.

## Testing

Test in a real browser, with Playwright or Vitest browser mode: component
roles and names live in shadow roots, which Testing Library queries never
enter. Before you write a test that finds a component by role, waits for it
to render or checks a `ki-alert`, read `references/testing.md`.

## Before you finish

- [ ] Every `ki-*` tag you used is registered (subpath or loader) and every
      icon name is imported.
- [ ] Before first paint, load the core once and the sheet of every `ki-*`
      tag your markup uses, or load the full sheet once.
- [ ] Every attribute, slot and event name was read from the contract, not
      guessed; enum values are spelled as listed.
- [ ] Every control has an accessible name; one primary action per view.
- [ ] No hard-coded colours, spacings or radii fight the tokens.
- [ ] You looked at the page in a real browser, in light and dark scheme.

Generative UI (an agent producing UI at run time) has its own rules and its
own skill: `kimen-genui`.
