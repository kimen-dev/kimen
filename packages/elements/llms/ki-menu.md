# ki-menu

> A popup of actions opened by a button in the same document or shadow root. Set label to name the action list independently of the trigger.

## When to use

row actions, account commands, split buttons, and overflow actions.

## When not to use

form values, navigation destinations, or long action lists.

## Examples

# Menu examples

## Row actions

Register `ki-button`, `ki-menu`, `ki-menu-item`, `ki-menu-group`, and
`ki-divider` when using the elements individually.

```html
<ki-button id="row-actions" type="button">Actions</ki-button>
<ki-menu id="row-menu" anchor="row-actions" label="Row actions" filter-label="Filter actions">
  <ki-menu-group label="Edit">
    <ki-menu-item value="rename" shortcut="F2">Rename</ki-menu-item>
    <ki-menu-item value="duplicate">Duplicate</ki-menu-item>
    <ki-menu-item value="move" disabled>Move to…</ki-menu-item>
    <ki-menu-item value="pin" type="checkbox" checked>Pin to sidebar</ki-menu-item>
  </ki-menu-group>
  <ki-divider></ki-divider>
  <ki-menu-item value="delete" tone="danger">Delete</ki-menu-item>
</ki-menu>
```

```js
const menu = document.getElementById('row-menu');
menu.addEventListener('ki-select', ({ detail: { value, checked } }) => {
  dispatchRowAction(value, checked);
});
```

A plain action emits its value and closes the popup. A checkbox also emits its
new checked state and keeps the popup open. A radio selection emits
`checked: true`, clears its peer radios and closes the popup. Place independent
radio sets in distinct groups.

## Bind each item from markup

The chosen `ki-menu-item` also dispatches its own `ki-activate` event with
`{ value }`, for pointer and keyboard activation alike. It bubbles, is composed,
never fires for a disabled item and arrives just before the menu's `ki-select`.
Declarative tools can bind each item without relaying the menu's event. This
htmx example gives each action its own request:

```html
<ki-button id="row-actions" type="button">Actions</ki-button>
<ki-menu anchor="row-actions" label="Row actions">
  <ki-menu-item value="inspect" data-hx-get="/resources/42" data-hx-trigger="ki-activate" data-hx-target="#detail">Inspect</ki-menu-item>
  <ki-menu-item value="delete" tone="danger" data-hx-get="/resources/42/delete" data-hx-trigger="ki-activate" data-hx-target="#dialog-slot">Delete…</ki-menu-item>
</ki-menu>
```

htmx also reads the `data-hx-*` spelling of its attributes.

Alpine reads it the same way with `@ki-activate="open('inspect')"` on the item.

## Account menu

```html
<button id="account" type="button" aria-label="AG, account for Ana García">AG</button>
<ki-menu anchor="account" label="Account actions" placement="bottom-end">
  <p slot="header">Ana García<br />ana@example.com</p>
  <ki-divider></ki-divider>
  <ki-menu-item value="profile">Profile</ki-menu-item>
  <ki-menu-item value="sign-out">Sign out</ki-menu-item>
</ki-menu>
```

Include the trigger's visible initials in its accessible name. Keep header
content informational and put actions in `ki-menu-item`. A `start` slot can
hold a decorative SVG or avatar. The application owns the shortcuts displayed
by `shortcut`.

With a filter, supply `filter-label` and optionally localize `clear-label` and
`filter-results-label`, retaining `{count}` where the number should appear.

# When to use Menu

Use Menu for commands on the same object, account actions, split buttons and
overflow actions. Keep destructive actions at the end after a divider. Pick
a select for a form value, links for navigation, or a dialog or page for
long action lists.

Supply a host-authored trigger with an ID in the same DOM tree. Bind the
catalog action on the menu's declared `ki-select` event. Application DOM
listeners can read the selected item's `value` and optional `checked` from
the event detail.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-menu`: the default, only the tokens ki-menu needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `anchor` (string, default '', ID of another element of the same spec): Literal ID of the menu button in the same document or containing shadow root.
- `clear-label` (string, default 'Clear filter'): Accessible name of the button that clears a nonempty filter.
- `filter-label` (string, default ''): Accessible name and placeholder of the filter. Omit to hide the field.
- `filter-results-label` (string, default 'Matching actions: {count}'): Polite results message. The menu substitutes the number of matches for `{count}`.
- `label` (string | undefined): Accessible name of the action list. Omit to use the trigger's name.
- `open` (boolean, default false): Whether the popup is open. Reflected when the user opens or dismisses it.
- `placement` ("bottom-end" | "bottom-start" | "top-end" | "top-start", default 'bottom-start'): Preferred side and logical alignment. Flips when the opposite side has more room.

## JavaScript properties

None.

## Slots

- (default): Place ki-menu-item, ki-menu-group, and ki-divider here.
- `header`: Informational content above the actions, such as account details.

## Parts

- `filter`: The filter field.
- `filter-row`: The filter's search icon, field and clear control, outlined while one of them has focus.
- `header`: The informational header.
- `menu`: The named menu containing the actions.
- `popup`: The anchored surface.

## Events

- `ki-select` (CustomEvent<KiMenuSelectDetail>): Reports the selected action and, for a checkbox or radio, its new checked state.

## Methods

None.

## CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-input-font-size-touch`: dimension used by the input component for the text a person types under a coarse primary pointer: 16px, under which Safari on iOS zooms the page into the focused field. The onmars type scale has no 16px step. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-menu-backdrop-filter`: Complete backdrop filter applied to the popup. Default: `var(--ki-effect-component-menu-backdrop-filter)`.
- `--ki-menu-bg`: Base fill of the popup surface. Default: `var(--ki-surface-raised)`.
- `--ki-menu-bg-image`: Optional image composited over the popup fill. Default: `var(--ki-surface-image-menu)`.
- `--ki-menu-border`: Popup edge and the filter divider. Default: `var(--ki-outline-low-em)`.
- `--ki-menu-border-width`: Thickness of menu border and dividers. Default: `var(--ki-menu-layout-edge-width)`.
- `--ki-menu-fg`: Text over the popup surface. Default: `var(--ki-text-high-em)`.
- `--ki-menu-filter-icon-size`: Size of the filter icons. Default: `var(--ki-glyph-size-md)`.
- `--ki-menu-focus-color`: Color of a visible keyboard focus outline. Default: `var(--ki-focus-ring-color)`.
- `--ki-menu-focus-width`: Width of a visible keyboard focus outline. Default: `var(--ki-focus-ring-width)`.
- `--ki-menu-font-family`: Family for action labels and the filter. Default: `var(--ki-typography-family-body)`.
- `--ki-menu-font-size`: Text size for action labels and the filter. Default: `var(--ki-typography-size-body-1)`.
- `--ki-menu-gap`: Inline space between the parts of a row. Default: `var(--ki-menu-layout-inline-space)`.
- `--ki-menu-inline-padding`: Start and end inset of an action, group label, or filter. Default: `var(--ki-menu-layout-inline-space)`.
- `--ki-menu-item-height`: Default action row minimum height. Default: `var(--ki-menu-layout-row-min)`.
- `--ki-menu-item-radius`: Action row corner radius. Default: `var(--ki-menu-layout-row-radius)`.
- `--ki-menu-line-height`: Line height for action labels and the filter. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-menu-max-block-size`: Maximum popup height, bounded by the viewport. Default: `var(--ki-menu-layout-block-max)`.
- `--ki-menu-max-inline-size`: Maximum popup width, bounded by the viewport. Default: `var(--ki-menu-layout-inline-max)`.
- `--ki-menu-meta-bg`: Background behind shortcut hints and the filter placeholder. Default: `var(--ki-surface-raised)`.
- `--ki-menu-meta-fg`: Foreground for shortcut hints and the filter placeholder. Default: `var(--ki-text-supporting)`.
- `--ki-menu-min-inline-size`: Default minimum popup width, bounded by the viewport. Default: `var(--ki-menu-layout-inline-min)`.
- `--ki-menu-padding`: Space inside the popup. Default: `var(--ki-menu-layout-surface-padding)`.
- `--ki-menu-radius`: Popup corner radius. Default: `var(--ki-menu-layout-surface-radius)`.
- `--ki-menu-shadow`: Popup elevation shadow. Default: `var(--ki-elevation-e3)`.
- `--ki-menu-touch-target`: Minimum action and filter height for coarse pointers. Default: `var(--ki-menu-layout-touch-row-min)`.
