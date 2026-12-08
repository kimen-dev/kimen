# ki-chip-group

> A named collection of filter, input or assist chips, with optional ordering.

## When to use

label related chips or let people change their reading order.

## When not to use

choose exactly one option or submit a form value.

## Examples

# Chip group examples

## Recipients

Link the group's `focus-target` to the entry field. On Enter, the app
uses the entered name to add a removable chip and clears the field. Removing
the final chip returns focus to the field.

```html
<ki-chip-group label="Recipients" type="input" focus-target="recipient">
  <ki-chip value="ana" removable>Ana García</ki-chip>
  <ki-chip value="luis" removable>Luis</ki-chip>
</ki-chip-group>
<ki-input id="recipient" label="Add recipient"></ki-input>
```

## Sort by

Use `reorderable` for lists where order matters, such as sort criteria,
priorities or steps. Leave it off for recipients and tags. Drag the pill to
a gap, press one grip and then another, or press Alt+Left/Right on a focused
chip. Listen for `ki-reorder` to update the summary from the new chip order.

```html
<ki-chip-group label="Sort by" type="input" reorderable>
  <ki-chip value="priority">Priority</ki-chip>
  <ki-chip value="due">Due date</ki-chip>
  <ki-chip value="owner">Owner</ki-chip>
</ki-chip-group>
<p>Sorted by Priority, then Due date, then Owner.</p>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-chip-group`: the default, only the tokens ki-chip-group needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `focus-target` (string | undefined, ID of another element of the same spec): ID of the entry field in the same document or shadow root for focus after the last chip.
- `label` (string, default ''): Accessible name for the group or list.
- `reorder-announcement` (string, default '{label} moved to position {position} of {total}.'): Localized polite message using {label}, {position} and {total}. Position is one-based.
- `reorderable` (boolean, default false): Enables dragging pills into gaps, pointer pick-and-place and Alt+Left/Right.
- `type` ("assist" | "filter" | "input", default 'filter'): Shared chip kind and collection semantics. Input chips are presented as a list.

## JavaScript properties

None.

## Slots

- (default): Direct ki-chip children in reading order.

## Parts

- `group`: The wrapping chip layout.

## Events

- `ki-reorder` (CustomEvent<KiChipReorderDetail>): Emitted after moving a chip. Indices are zero-based positions in the visible chip collection.

## Methods

None.

## CSS custom properties

- `--ki-chip-group-font-family`: Font family inherited by chip group content. Default: `var(--ki-typography-family-body)`.
- `--ki-chip-group-gap`: Gap between adjacent chips and rows. Default: `var(--ki-control-compact-pill-collection-gap)`.
- `--ki-chip-group-insertion-color`: Color of the drag insertion marker. Default: `var(--ki-focus-ring-color)`.
- `--ki-chip-group-insertion-thickness`: Thickness of the drag insertion marker. Default: `var(--ki-focus-ring-width)`.
- `--ki-chip-height-sm`: Small height of a compact pill. Default: `var(--ki-control-compact-pill-height-sm)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
