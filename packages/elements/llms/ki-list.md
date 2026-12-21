# ki-list

> A vertical list of read-only entries, navigation links, settings controls, or options in a single- or multiple-selection listbox.

## When to use

settings, contacts, results, navigation or visible choices composed
from primary text, supporting text and optional media. Name interactive lists.

## When not to use

popup action menus, tabular data, or rows with several actions.

## Examples

The list accepts only `ki-list-item` children (other children are unsupported); each item's default slot is the primary text line:

```html
<ki-list>
  <ki-list-item>Ada Lovelace</ki-list-item>
  <ki-list-item>Grace Hopper</ki-list-item>
  <ki-list-item>Margaret Hamilton</ki-list-item>
</ki-list>
```

Full item composition — `start` for leading media (decorative beside the visible name, so the avatar carries no `label`), `secondary` for supporting text and `end` for trailing meta:

```html
<ki-list>
  <ki-list-item>
    <ki-avatar slot="start" initials="AL" size="sm"></ki-avatar>
    Ada Lovelace
    <span slot="secondary">Analytical engine programs</span>
    <ki-badge slot="end" tone="success">Active</ki-badge>
  </ki-list-item>
  <ki-list-item>
    <ki-avatar slot="start" initials="GH" size="sm"></ki-avatar>
    Grace Hopper
    <span slot="secondary">Compilers and COBOL</span>
    <span slot="end">1906–1992</span>
  </ki-list-item>
</ki-list>
```

```html
<ki-list label="Settings">
  <ki-list-item href="/settings/account">
    Account
    <span slot="secondary">Name, email, password</span>
  </ki-list-item>
</ki-list>
```

```html
<ki-list label="Reviewers" selection="multiple" name="reviewers" required>
  <ki-list-item value="ana" selected>Ana Garcia</ki-list-item>
  <ki-list-item value="luis">Luis Perez</ki-list-item>
</ki-list>
```

```html
<ki-list label="Notifications">
  <ki-list-item>
    Email digest
    <span slot="secondary">Every Monday</span>
    <ki-switch slot="end" checked></ki-switch>
  </ki-list-item>
</ki-list>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-list`: the default, only the tokens ki-list needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string | undefined): Accessible name for a list with links, options or trailing controls.
- `name` (string | undefined): Form field name. Multiple selection submits repeated entries under this name.
- `required` (boolean, default false): Requires at least one enabled choice in a selection list.
- `selection` ("multiple" | "none" | "single", default 'none'): Enables single or multiple selection. The default supports static, link and control rows.

## JavaScript properties

- `value` (KiListValue, default null): Selected value or null in single selection, or selected values in source order in multiple selection. Assign a fresh array to change multiple selection. In HTML or catalog specs, set `selected` on the initial rows.

## Slots

- (default): Direct `ki-list-item` children.

## Parts

- `list`: List surface that owns background, padding, gap and dividers.

## Events

- `ki-change` (CustomEvent<KiListChangeDetail>): Fires once per user selection change, after updating the form value.

## Methods

None.

## CSS custom properties

- `--ki-card-border-color`: Card border color. Set the border width to show an edge. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-none)`.
- `--ki-card-border-width`: dimension used by the card component for border width. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-list-bg`: color used by the list component for background. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-surface-s0)`.
- `--ki-list-border-color`: Frame colour derived from the card boundary. Default: `var(--ki-card-border-color)`.
- `--ki-list-gap`: Gap between list rows. Default: onmars `var(--ki-space-xxs)`, material3 `var(--ki-space-zero)`.
- `--ki-list-item-divider-color`: color used by the list component for item divider color. Default: onmars `var(--ki-outline-base-em)`, material3 `var(--ki-outline-med-em)`.
- `--ki-list-item-divider-width`: Divider width between list items. Increase it from zero to show a separator. Default: onmars `var(--ki-space-zero)`, material3 `0.0625rem`.
- `--ki-list-padding`: List container padding. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-list-radius`: List container corner radius. Default: onmars `var(--ki-radius-component-lg)`, material3 `var(--ki-radius-0)`.
- `--ki-motion-distance-xs`: Motion travel distance xs (2px): hover-lift offsets. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-duration-medium-1`: Medium motion duration 1. Material 3 uses 250ms and Onmars uses 240ms. Default: onmars `var(--ki-duration-moderate)`, material3 `250ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
