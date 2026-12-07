# ki-diff

> Review line changes in a unified table or paired old and new columns.

## When to use

review a proposed edit to one text file.

## When not to use

display an entire source file or edit it inline.

## Examples

# ki-diff examples

Provide `old` and `new` source or a single-file unified `patch` with hunk headers. Both layouts show the original and revised line numbers and label each addition or removal. Use the layout chooser to compare the revisions side by side or reveal folded context for more detail. Set `actions` to offer Accept and Reject and handle `ki-accept` and `ki-reject` in your application. Show more opens the next page of rows in a large comparison. If the work budget runs out, the viewer marks the unresolved range and disables Accept. Accept is also disabled for invalid patches.

## Unified

```html
<ki-diff filename="palette.ts" old="const limit = 10;" new="const limit = 8;" actions></ki-diff>
```

## Split

```html
<ki-diff layout="split" filename="palette.ts" old="const limit = 10;" new="const limit = 8;"></ki-diff>
```

## Context

```html
<ki-diff old="old&#10;0&#10;1&#10;2&#10;3&#10;4&#10;5&#10;6&#10;7&#10;8&#10;end" new="new&#10;0&#10;1&#10;2&#10;3&#10;4&#10;5&#10;6&#10;7&#10;8&#10;end"></ki-diff>
```

## Empty

```html
<ki-diff></ki-diff>
```

## Invalid patch

```html
<ki-diff patch="invalid"></ki-diff>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-diff`: the default, only the tokens ki-diff needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `accept-label` (string, default 'Accept'): Label of the acceptance action.
- `actions` (boolean, default false): Offer Accept and Reject decisions for the host to handle.
- `added-label` (string, default 'Added'): Accessible label of an addition marker.
- `change-label` (string, default 'Change'): Label for a column containing change markers.
- `empty-label` (string, default 'No lines'): Message when neither source contains a line.
- `filename` (string | undefined): File name displayed and reported with decisions.
- `hide-context-label` (string, default 'Hide unchanged lines'): Label for folding an unchanged block again.
- `invalid-patch-label` (string, default 'Invalid unified patch'): Message when the patch cannot be read.
- `label` (string, default 'Changes'): Accessible name of the change table and scroll region.
- `layout` ("split" | "unified", default 'unified'): Current table layout. Can be changed through the built-in layout chooser.
- `layout-label` (string, default 'Layout'): Accessible name of the layout chooser.
- `more-label` (string, default 'Show more'): Label for the next page of rows.
- `new` (string, default ''): Revised source text. Ignored when a patch is provided.
- `new-line-label` (string, default 'New line'): Label for the revised line-number column.
- `old` (string, default ''): Original source text. Ignored when a patch is provided.
- `old-line-label` (string, default 'Old line'): Label for the original line-number column.
- `patch` (string | undefined): An optional unified patch for a single file, including its hunk headers.
- `previous-label` (string, default 'Previous rows'): Label for the previous page of rows.
- `reject-label` (string, default 'Reject'): Label of the rejection action.
- `removed-label` (string, default 'Removed'): Accessible label of a removal marker.
- `show-context-label` (string, default 'Show unchanged lines'): Label for revealing an unchanged block.
- `source-label` (string, default 'Source'): Label for a column containing source.
- `split-label` (string, default 'Split'): Label of the split option.
- `unified-label` (string, default 'Unified'): Label of the unified option.
- `unresolved-label` (string, default 'Unresolved lines'): Message before the old and new ranges of a comparison that exceeded the work budget.

## Slots

None.

## Parts

- `footer`: Accept and Reject controls.
- `frame`: The diff surface.
- `header`: Filename, change totals and layout chooser.
- `scroll`: The named table scroll region.

## Events

- `ki-accept` (CustomEvent<{ filename?: string }>): Emitted when a reader accepts the proposed changes.
- `ki-reject` (CustomEvent<{ filename?: string }>): Emitted when a reader rejects the proposed changes.

## Methods

None.

## CSS custom properties

- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-font-family`: Typeface for source and line numbers. Default: `var(--ki-typography-family-mono)`.
- `--ki-code-font-size`: Compact text size for caption and source. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-code-line-height`: Line box height for caption and source. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-code-padding`: Inset of the source and leading caption edge. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-code-radius`: Corner radius of the figure. Default: `var(--ki-radius-component-lg)`.
- `--ki-diff-added-success-bg`: Added line surface. Default: `var(--ki-surface-success-tint)`.
- `--ki-diff-added-success-fg`: Added line text. Default: `var(--ki-text-high-em)`.
- `--ki-diff-bg`: Diff surface. Default: `var(--ki-code-bg)`.
- `--ki-diff-divider-color`: Split column separator. Default: `var(--ki-code-border)`.
- `--ki-diff-fg`: Diff text. Default: `var(--ki-code-fg)`.
- `--ki-diff-frame-bg`: Default bg for the rendered diff. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-diff-bg)`.
- `--ki-diff-radius`: Card corner radius. Default: onmars `var(--ki-card-radius)`, material3 `initial`.
- `--ki-diff-removed-danger-bg`: Removed line surface. Default: `var(--ki-surface-danger-tint)`.
- `--ki-diff-removed-danger-fg`: Removed line text. Default: `var(--ki-text-high-em)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-sm`: The sm spacing step for a stack or grid gap. Default: `var(--ki-space-sm)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-menu-max-block-size`: Maximum popup height, bounded by the viewport. Default: `var(--ki-menu-layout-block-max)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-success-high-em`: semantic color for text success high em. Default: `light-dark(var(--ki-color-success-700),var(--ki-color-success-300))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
