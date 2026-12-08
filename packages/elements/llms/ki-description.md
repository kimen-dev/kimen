# ki-description

> Supplies a named value to a description list.

## When to use

place a name and a text or rich value inside ki-description-list.

## When not to use

render a standalone term or a row in a multi-record table.

## Examples

# Using ki-description

Use `name` for the field name. Slot the value as text or rich content. The parent supplies the native term and definition, in the order you author them.

```html
<ki-description-list layout="rows" label="Deployment">
  <ki-description name="Service">Billing API</ki-description>
  <ki-description name="Status"><ki-badge size="sm" tone="success">Passed</ki-badge></ki-description>
  <ki-description name="Commit"><code>9f3c2e1</code><ki-copy-button size="xs" variant="quaternary" value="9f3c2e1" label="Copy commit"></ki-copy-button></ki-description>
</ki-description-list>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-description`: the default, only the tokens ki-description needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `name` (string, required, default ''): Visible field name, rendered as the term by the parent description list.

## JavaScript properties

None.

## Slots

- (default): The field value, including any links, status badges or copy actions.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-description-value-gap`: Gap between value items. Default: `var(--ki-layout-spacing-xs)`.
