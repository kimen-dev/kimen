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
