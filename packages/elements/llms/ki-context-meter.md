# ki-context-meter

> Context window usage with a warning and an inspectable token breakdown.

## When to use

Show the remaining capacity of a conversation and where its tokens are spent.

## When not to use

Report billing, upload progress or unrelated quotas.

## Examples

# Using ki-context-meter

Show the context window share and the sources using it.

Provide the used and maximum token counts and optional labelled segments. The warning appears at `warn-at`, expressed as a fraction. The breakdown is available from the keyboard. Set `compactable` to show the action and handle `ki-compact` in the application.

```html
<ki-context-meter used="128000" max="200000" segments='[{"label":"Files","value":52100},{"label":"Conversation","value":75900}]' compactable></ki-context-meter>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-context-meter`: the default, only the tokens ki-context-meter needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `breakdown-label` (string, default 'Context window'): Accessible name and title of the breakdown.
- `compact-label` (string, default 'Compact conversation'): Visible label of the compaction action.
- `compactable` (boolean, default false): Set to offer the application a compaction request.
- `free-label` (string, default 'Free'): Label of the unused capacity.
- `label` (string, default 'Context used'): Accessible name of the meter; also prefixes the trigger description.
- `max` (number, required, default 0): Total token capacity of the context window.
- `other-label` (string, default 'Other'): Label of used tokens not assigned to a segment.
- `segments` (string | undefined): JSON array of labelled token counts for HTML and declarative surfaces.
- `usage-label` (string, default '{percent} of {max} tokens'): Trigger summary. {percent} and {max} are replaced with formatted counts.
- `used` (number, required, default 0): Number of context tokens used.
- `warn-at` (number, default 0.85): Fraction from 0 to 1 at or above which the warning appears.
- `warning-label` (string, default 'Almost full'): Warning shown at the threshold.

## JavaScript properties

- `segments` (readonly KiContextSegment[]): Token counts by source.

## Slots

None.

## Parts

- `bar`: Decorative segmented usage track.
- `breakdown`: Content of the anchored popover.
- `trigger`: Button with the current share.
- `warning`: Text shown above the configured threshold.

## Events

- `ki-compact` (CustomEvent<void>): Requests compaction of the conversation.

## Methods

None.

## CSS custom properties

- `--ki-button-md-icon-size`: dimension used by the button component for md icon size. Default: `var(--ki-space-4xl)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-context-meter-mark-color`: Used capacity ring. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-context-meter-series-1`: First breakdown color. Default: `var(--ki-text-high-em)`.
- `--ki-context-meter-series-2`: Second breakdown color. Default: `var(--ki-text-med-em)`.
- `--ki-context-meter-series-3`: Third breakdown color. Default: `var(--ki-text-low-em)`.
- `--ki-context-meter-track-color`: Empty capacity track. Default: `var(--ki-progress-track-color)`.
- `--ki-context-meter-trigger-fg`: Context trigger ink. Default: `var(--ki-button-quaternary-neutral-rest-fg)`.
- `--ki-context-meter-warning-fg`: Threshold warning ink. Default: `var(--ki-text-warning-high-em)`.
- `--ki-context-meter-warning-mark`: Threshold ring color. Default: `var(--ki-surface-warning-high-em)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-progress-linear-radius`: dimension used by the progress component for linear radius. Default: `var(--ki-radius-round)`.
- `--ki-spacing-action-compact-gap`: Compact gap between adjacent toolbar actions. Default: `var(--ki-space-xxs)`.
- `--ki-spacing-action-gap`: Gap between distinct actions in a horizontal group. Default: `var(--ki-space-md)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-spacing-standard-inset`: Standard content inset. Default: `var(--ki-space-xl)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
