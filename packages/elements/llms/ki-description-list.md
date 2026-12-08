# ki-description-list

> Displays the named fields of a single record as a native description list.

## When to use

present details of one deployment, invoice, person or tool call.

## When not to use

compare multiple records or collect input.

## Examples

# Using ki-description-list

Name the list with the record heading. Add a direct `ki-description` for each field. Use compact density for a tighter list or columns to stack names above values. A value can include a link, status badge or copy control.

```html
<ki-description-list layout="rows" label="Deployment">
  <ki-description name="Service">Billing API</ki-description>
  <ki-description name="Status"><ki-badge size="sm" tone="success">Passed</ki-badge></ki-description>
  <ki-description name="Commit"><code>9f3c2e1</code><ki-copy-button size="xs" variant="quaternary" value="9f3c2e1" label="Copy commit"></ki-copy-button></ki-description>
</ki-description-list>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-description-list`: the default, only the tokens ki-description-list needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `density` ("compact" | "default", default 'default'): Reduce the vertical space between fields with compact density.
- `label` (string, required, default ''): Accessible name for the list. Use the same text as the visible record heading.
- `layout` ("columns" | "rows", default 'rows'): Rows align field names. Columns stack each name above its value.

## JavaScript properties

None.

## Slots

- (default): Direct ki-description children, in reading order.

## Parts

- `list`: The native description list.
- `row`: A single term and definition pair.
- `term`: The visible field name.
- `value`: The field value.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-description-list-column-width`: Minimum field width in columns. Default: `var(--ki-layout-spacing-24xl)`.
- `--ki-description-list-row-compact-padding`: Compact row inset. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-description-list-row-divider-color`: Rule between rows. Default: `var(--ki-outline-low-em)`.
- `--ki-description-list-row-gap`: Gap between name and value. Default: `var(--ki-list-item-gap)`.
- `--ki-description-list-row-padding`: Row inset. Default: `var(--ki-list-item-padding-inline)`.
- `--ki-description-list-term-fg`: Field name ink. Default: `var(--ki-text-supporting)`.
- `--ki-description-list-value-fg`: Field value ink. Default: `var(--ki-text-high-em)`.
- `--ki-divider-thickness`: 1px thickness of the divider rule. Default: `var(--ki-size-border-hairline)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-list-item-primary-font-size`: dimension used by the list component for item primary font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-list-item-primary-font-weight`: font weight used by the list component for item primary font weight. Default: onmars `var(--ki-typography-weight-body-medium)`, material3 `var(--ki-typography-weight-body-normal)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
