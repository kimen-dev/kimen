# ki-stack

> An invisible flex container for one row or column with Kimen spacing steps.

## When to use

keep the same spacing in hand-written and generated layouts.

## When not to use

use ki-card for a visible surface, ki-grid for two axes, or navigation and sidebar for a page shell.

## Examples

# Stack examples

`ki-stack` is an invisible flex container for a single column or row. Its
`gap` accepts Kimen spacing steps, so a screen written by hand or generated
from the catalog can use the same spacing without writing layout CSS.

Use a stack for form fields, toolbars or any other one-dimensional group. Use
`ki-card` for a visible surface, `ki-grid` for rows and columns, and navigation
or a sidebar for the page shell. The stack keeps its children's reading and
focus order, including in right-to-left layouts.

The default gap is `md` (8px in onmars at a 16px root font size). See the
[gap table in the component guide](https://kimen.dev/docs/components/stack/#gap-steps)
for every step and its token.

## Alignment

| Property | Values | In a column | In a row |
| --- | --- | --- | --- |
| `align` | `start`, `center`, `end`, `stretch` (default), `baseline` | Cross axis (inline) | Cross axis (block) |
| `justify` | `start` (default), `center`, `end`, `between` | Main axis (block) | Main axis (inline) |

`align` positions the items and their text continues to inherit its alignment
from the page. `justify="between"` distributes spare space between items.

## Form fields

The default column arranges the fields from top to bottom with the large gap.

```html
<ki-stack gap="lg">
  <ki-input label="Name" name="name"></ki-input>
  <ki-input label="Email" name="email" type="email"></ki-input>
</ki-stack>
```

## A growing toolbar label

A direct child with `data-grow` takes a share of free space on the main
axis. In this row the label grows and pushes both actions to the inline end.

```html
<ki-stack direction="row" gap="sm" align="center">
  <strong data-grow>Order summary</strong>
  <ki-button type="button" variant="secondary">Cancel</ki-button>
  <ki-button type="button" variant="primary">Save</ki-button>
</ki-stack>
```

## A wrapping row

With `wrap`, items continue on a new flex line when they run out of room.
In a row that creates another row. In a height-constrained column it creates
another column.

```html
<ki-stack direction="row" gap="sm" wrap
  style="max-inline-size: var(--ki-layout-spacing-26xl)">
  <ki-button type="button" variant="secondary">Standard</ki-button>
  <ki-button type="button" variant="secondary">Express</ki-button>
  <ki-button type="button" variant="secondary">Pickup</ki-button>
</ki-stack>
```

## Space between items

Use `justify="between"` to put the subtotal label and amount at opposite
edges of the row.

```html
<ki-stack direction="row" gap="sm" align="center" justify="between">
  <span>Subtotal</span>
  <strong>€42</strong>
</ki-stack>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-stack`: the default, only the tokens ki-stack needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `align` ("baseline" | "center" | "end" | "start" | "stretch", default 'stretch'): Aligns items on the cross axis (column: inline, row: block), with stretch as the default. Text inherits the page alignment.
- `direction` ("column" | "row", default 'column'): Main axis, column by default.
- `gap` ("10xl" | "11xl" | "12xl" | "13xl" | "14xl" | "15xl" | "16xl" | "17xl" | "18xl" | "19xl" | "20xl" | "21xl" | "22xl" | "23xl" | "24xl" | "25xl" | "26xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "8xl" | "9xl" | "lg" | "md" | "sm" | "xl" | "xs" | "xxs" | "zero", default 'md'): Kimen spacing step, md by default. Unsupported values keep the default gap.
- `justify` ("between" | "center" | "end" | "start", default 'start'): Distributes items on the main axis (column: block, row: inline), with start as the default. Use between to share spare space between items.
- `wrap` (boolean, default false): Allows items to continue on a new flex line when space runs out. Defaults to false.

## JavaScript properties

None.

## Slots

- (default): The content in reading order. A direct child with data-grow takes a share of free space.

## Parts

- `stack`: The flex layout containing the slotted content.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-stack-gap`: Default gap of a stack. Default: `var(--ki-layout-spacing-md)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
