# ki-board-card

> A work item with keyboard, drag, and menu movement controls.

## When to use

Place a work item inside a ki-board-column.

## When not to use

For a standalone container or a regular list item.

## Examples

# ki-board-card examples

Show a movable work item in a board lane.

```html
<ki-board label="Sprint">
  <ki-board-column column-id="todo" label="To do" addable>
    <ki-board-card card-id="plan" heading="Plan the release">
      <ki-badge slot="labels" size="xs">Docs</ki-badge>
      <ki-avatar slot="assignee" size="xxs" label="Ana García" initials="AG"></ki-avatar>
    </ki-board-card>
  </ki-board-column>
  <ki-board-column column-id="doing" label="Doing" wip-limit="1">
    <ki-board-card card-id="build" heading="Build the release"></ki-board-card>
    <ki-board-card card-id="check" heading="Check the packages"></ki-board-card>
  </ki-board-column>
  <ki-board-column column-id="done" label="Done"></ki-board-column>
</ki-board>
```

Give the card a stable `card-id` and a visible `heading` or title in the default slot. Use the `labels` and `assignee` slots for supporting details. The drag handle and move menu offer the same placement options.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-board-card`: the default, only the tokens ki-board-card needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `card-id` (string | undefined, required): Stable application ID. In HTML, the host id also works.
- `heading` (string | undefined, required): Visible card title and movement control name.
- `instructions-label` (string, default 'Use Space to pick up, arrows to choose a position, Space to drop, or Escape to cancel.'): Localized keyboard instructions.
- `menu-label` (string, default 'Move to: {card}'): Localized menu trigger and popover label.
- `move-label` (string, default 'Move {card}'): Localized keyboard and pointer handle name.
- `no-moves-label` (string, default 'No other positions'): Localized message when there are no other positions.

## JavaScript properties

None.

## Slots

- (default): Visible content. Supply the card title here when the heading prop is absent.
- `assignee`: Avatar or other assignee information.
- `labels`: Badges that categorize the item.

## Parts

- `card`: Card surface.
- `handle`: Drag and keyboard movement control.
- `heading`: Work item title.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-board-card-bg`: Card surface. Default: `var(--ki-card-bg)`.
- `--ki-board-card-border`: Card edge. Default: `var(--ki-outline-low-em)`.
- `--ki-board-card-fg`: Card text. Default: `var(--ki-card-fg)`.
- `--ki-board-card-padding`: Card inset. Default: `var(--ki-card-gap)`.
- `--ki-board-card-radius`: Card corner. Default: `var(--ki-radius-component-md)`.
- `--ki-board-drop-color`: Move destination marker. Default: `var(--ki-focus-ring-color)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-card-hover-overlay`: Pointer hover state layer on a primary-action card. Default: `var(--ki-surface-hover-overlay)`.
- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-text-supporting`: Supporting text of an enabled control: field labels, placeholders, list secondary lines, quiet button labels and unselected tabs. A role, distinct from the med-em emphasis step it resolves to, so a mode can strengthen enabled supporting text without touching the disabled ink that also draws from med-em (directly, or through text.muted). Default: `var(--ki-text-med-em)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
