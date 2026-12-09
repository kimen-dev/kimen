# ki-tour-step

> An authored step in a feature tour.

## When to use

Point a ki-tour step at an element with an ID in the same tree.

## When not to use

Standalone help that should remain visible.

## Examples

# Using ki-tour-step

Place this element directly in `ki-tour`. Set `for` to an element ID in the same tree and write a short `heading`. The default slot supplies plain text instructions. The parent presents the step and the spotlight.

```html
<ki-button id="tour-import" size="sm" type="button">Import</ki-button>
<ki-tour open>
  <ki-tour-step for="tour-import" heading="Import data">Choose a CSV.</ki-tour-step>
</ki-tour>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-tour-step`: the default, only the tokens ki-tour-step needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `for` (string, required, default '', ID of another element of the same spec): Literal target ID in the same tree.
- `heading` (string, required, default ''): Visible heading and accessible name of the step.

## JavaScript properties

None.

## Slots

- (default): Plain text instructions displayed in the tour dialog.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
