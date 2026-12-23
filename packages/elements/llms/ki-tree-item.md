# ki-tree-item

> An item or expandable branch inside a ki-tree. For static pages, use a direct native a[href] as the default-slot row label. It works before registration, owns its link attributes and receives the tree's keyboard focus. The host href only applies to the generated link.

## When to use

label a file, category or destination in a hierarchy. Nest more
ki-tree-item children for a branch.

## When not to use

standalone controls, form checkboxes, or a row with other
interactive descendants.

## Examples

## Links that work before registration

Use one direct `a[href]` in the default slot for static pages, search engines and agents that read the initial HTML. Put `href`, `target`, `rel`, `download` and any `aria-current` marker on the anchor. The host `href` form creates a link after registration.

```html
<ki-tree label="Documentation" selection="none">
  <ki-tree-item>
    <a href="/guides">Guides</a>
    <ki-tree-item><a href="/guides/setup">Setup</a></ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

The tree manages the anchor’s tab stop. Arrow keys still move focus and expand or collapse branches. Enter follows the destination, and Space selects or checks the row when selection is enabled. The containing tree item exposes branch and selection state.

When a row is disabled, the registered tree marks the authored link as disabled and blocks activation. Without JavaScript, the anchor works like any link.

# Tree item examples

Place each item directly in a `ki-tree` or another `ki-tree-item`. Put the
label text before the child items. A disabled item stays in the tree's
arrow-key sequence and cannot be activated.

```html
<ki-tree label="Project files">
  <ki-tree-item expanded>
    src
    <ki-tree-item selected>ki-dialog.ts</ki-tree-item>
    <ki-tree-item disabled>Archived code</ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

Import the decorative glyph before the tree mounts if you set `icon-name`.

```js
import '@kimen/elements/icons/file-code';
```

```html
<ki-tree label="Project files">
  <ki-tree-item icon-name="file-code">ki-dialog.ts</ki-tree-item>
</ki-tree>
```

## Show a status at the end of the row

Put a short word or badge in the `end` slot, such as a draft or published marker. It sits at the end of the row. Assistive technology reads it as the item's description, after the name, so it never changes the name. Type-ahead matches the label only. Keep the content non-interactive.

```html
<ki-tree label="Documents">
  <ki-tree-item>Introduction<span slot="end">draft</span></ki-tree-item>
</ki-tree>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-tree-item`: the default, only the tokens ki-tree-item needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `disabled` (boolean, default false): Keep the row discoverable by keyboard while preventing user activation.
- `expanded` (boolean, default false): Whether a branch reveals its children. Has no visible effect on a leaf.
- `href` (string | undefined, URL): Native destination of the row. Prefer selection="none" for navigation trees.
- `icon-name` (string | undefined): Optional decorative icon. Import the named Kimen glyph before mounting the tree.
- `lazy` (boolean, default false): Request children on the first empty expansion. Clear it to finish an empty load.
- `loading-label` (string, default 'Loading'): Localized text for the spinner status during an outstanding lazy request.
- `selected` (boolean, default false): Selected state. The tree keeps it in sync with single selection or fully checked branches.

## JavaScript properties

None.

## Slots

- (default): The row label or native destination, and directly nested ki-tree-item children.
- `end`: A short status word or badge at the end of the row, such as draft or published. Assistive technology reads it as the item's description after its name, and it never joins the name or the type-ahead text. Keep it non-interactive.

## Parts

- `checkbox`: Check-state indicator and hit area in multiple selection.
- `disclosure`: Leading hit area and direction indicator of a branch.
- `end`: The container of the end slot. Hidden while the slot is empty.
- `group`: The region containing the expanded child items.
- `label`: Visible row text or native destination link.
- `row`: The painted and focus-highlighted item row.

## Events

- `ki-collapse` (CustomEvent<{ item: HTMLKiTreeItemElement }>): Emitted when an existing branch collapses, also when `expanded` is cleared: it can fire without a gesture.
- `ki-expand` (CustomEvent<{ item: HTMLKiTreeItemElement }>): Emitted when an existing branch expands, also when `expanded` is set: it can fire without a gesture.
- `ki-load` (CustomEvent<{ item: HTMLKiTreeItemElement }>): Emitted once when an empty lazy branch first opens, also one rendered expanded: it can fire without a gesture. The listener supplies the children.

## Methods

None.

## CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-control`: Outline for empty controls such as fields, checkboxes, radios and switches. Keep at least 3:1 against supported surfaces (s0–s2). Default: onmars `light-dark(#86827b,#7f7c77)`, material3 `light-dark(#79747e,#938f99)`.
- `--ki-outline-primary-high-em`: semantic color for outline primary high em. Default: onmars `light-dark(var(--ki-color-brand-500),var(--ki-color-brand-300))`, material3 `light-dark(#6750a4,#d0bcff)`.
- `--ki-surface-primary-med-em`: semantic color for surface primary med em. Default: onmars `light-dark(#1d1a16,#edebe7)`, material3 `light-dark(#6750a4,#d0bcff)`.
- `--ki-surface-primary-tint`: A primary tint that holds content (alert and badge fills, the indeterminate checkbox box): the translucent primary-low-em-alpha over the page. Distinct from a state wash, which draws from the same tint ramp directly: reduced transparency makes this one opaque and leaves the washes translucent. Default: onmars `light-dark(#ffebe5,#452319)`, material3 `var(--ki-surface-primary-low-em-alpha)`.
- `--ki-surface-s0`: semantic color for surface s0. Default: onmars `light-dark(var(--ki-color-white-100),var(--ki-color-dark-950))`, material3 `light-dark(#fef7ff,#141218)`.
- `--ki-text-primary-high-em`: semantic color for text primary high em. Default: onmars `light-dark(#ad411c,#dd9781)`, material3 `light-dark(#4f378b,#eaddff)`.
- `--ki-text-primary-on-primary`: semantic color for text primary on primary. Default: onmars `light-dark(var(--ki-color-white-100),var(--ki-color-dark-950))`, material3 `light-dark(var(--ki-color-white-100),#381e72)`.
- `--ki-tree-disclosure-duration`: Disclosure turn duration. Default: `var(--ki-motion-duration-short-3)`.
- `--ki-tree-disclosure-easing`: Disclosure turn easing. Default: `var(--ki-motion-easing-standard)`.
- `--ki-tree-edge-width`: Width of the surface and checkbox outlines. Default: `var(--ki-menu-layout-edge-width)`.
- `--ki-tree-focus-ring-color`: Ink of the focused row outline. Default: `var(--ki-focus-ring-color)`.
- `--ki-tree-focus-ring-width`: Width of the focused row outline. Default: `var(--ki-focus-ring-width)`.
- `--ki-tree-hover-bg`: Fill of an unselected row hovered by a fine pointer. Default: `var(--ki-surface-s2)`.
- `--ki-tree-hover-fg`: Text of an unselected row hovered by a fine pointer. Default: `var(--ki-text-high-em)`.
- `--ki-tree-icon-fg`: Default ink of the decorative row icons. Default: `var(--ki-text-med-em)`.
- `--ki-tree-indent`: Inline indentation per hierarchy level. Default: `var(--ki-tree-layout-indent)`.
- `--ki-tree-item-box-radius`: Rounding of the visual checkbox indicator, as in ki-checkbox. Default: `var(--ki-radius-sm)`.
- `--ki-tree-item-box-size`: Size of the visual checkbox indicator. Default: `var(--ki-glyph-size-sm)`.
- `--ki-tree-item-checkbox-gap`: Space between the checkbox and the label. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-tree-item-gap`: Space between an optional item icon and its label. Default: `var(--ki-spacing-action-inset)`.
- `--ki-tree-item-padding`: Inline-end inset of an item row. Default: `var(--ki-spacing-action-gap)`.
- `--ki-tree-item-radius`: Rounding of a highlighted item row. Default: `var(--ki-tree-layout-row-radius)`.
- `--ki-tree-item-target`: Minimum inline target of a disclosure or checkbox. Default: `var(--ki-tree-layout-item-target)`.
- `--ki-tree-row-gap`: Space between adjacent visible tree rows. Default: `var(--ki-space-xxs)`.
- `--ki-tree-row-height`: Minimum block size before density adjustment. Default: `var(--ki-tree-layout-row-min)`.
- `--ki-tree-selected-bg`: Fill of a selected or checked row. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-tree-selected-fg`: Text and glyph ink on a selected row. Default: `var(--ki-text-primary-on-primary-light)`.
- `--ki-tree-touch-row-min`: Minimum row block size on a coarse pointer. Default: `var(--ki-tree-layout-touch-row-min)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
