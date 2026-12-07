# ki-menu-group

> A named group of related actions in a ki-menu.

## When to use

name a set of related actions or scope exclusive radio items in a menu.

## When not to use

standalone sections or nested menus.

## Examples

# Menu group

Provide a group label and place menu items or dividers in its default slot. A group scopes its own exclusive radio selection.

```html
<button id="actions" type="button">Actions</button>
<ki-menu anchor="actions">
  <ki-menu-group label="Edit"><ki-menu-item value="rename">Rename</ki-menu-item></ki-menu-group>
</ki-menu>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-menu-group`: the default, only the tokens ki-menu-group needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string, default ''): Visible and accessible group name.

## Slots

- (default): The ki-menu-item and ki-divider children of the group.

## Parts

- `label`: The visible group name.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-menu-font-family`: Family for action labels and the filter. Default: `var(--ki-typography-family-body)`.
- `--ki-menu-group-bg`: Background behind group labels. Default: `var(--ki-surface-raised)`.
- `--ki-menu-group-fg`: Foreground for group labels. Default: `var(--ki-text-supporting)`.
- `--ki-menu-group-label-padding-block-end`: Padding below a group title. Default: `var(--ki-space-xs)`.
- `--ki-menu-group-label-padding-block-start`: Space above a group title. Default: `var(--ki-space-md)`.
- `--ki-menu-group-label-weight`: Weight of group labels. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-menu-inline-padding`: Start and end inset of an action, group label, or filter. Default: `var(--ki-menu-layout-inline-space)`.
- `--ki-menu-item-height`: Default action row minimum height. Default: `var(--ki-menu-layout-row-min)`.
- `--ki-menu-line-height`: Line height for action labels and the filter. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-menu-meta-font-size`: Size of metadata and group labels. Default: onmars `var(--ki-typography-size-caption-1)`, material3 `var(--ki-typography-size-caption-2)`.
- `--ki-menu-meta-line-height`: Line height of metadata and group labels. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-menu-padding`: Space inside the popup. Default: `var(--ki-menu-layout-surface-padding)`.
- `--ki-menu-touch-target`: Minimum action and filter height for coarse pointers. Default: `var(--ki-menu-layout-touch-row-min)`.
