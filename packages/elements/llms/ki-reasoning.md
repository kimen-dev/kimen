# ki-reasoning

> A disclosure for the assistant's progress or plan, with a localized summary.

## When to use

present assistant-supplied steps, progress or a completed plan alongside the answer.

## When not to use

hide the answer or controls the user needs to complete a task. Use a general disclosure for unrelated content.

## Examples

# Using ki-reasoning

## Show a plan while it develops

```html
<ki-reasoning open>
  <ol>
    <li>Check the inputs.</li>
  </ol>
</ki-reasoning>
```

Add subsequent list items as the assistant produces them. The default state is
collapsed. Set `open` to show the steps immediately.

## Show the elapsed time after completion

```html
<ki-reasoning status="done" duration="12000">
  <ol>
    <li>Check the inputs.</li>
    <li>Compare the available outcomes.</li>
  </ol>
</ki-reasoning>
```

The summary reads “Thought for 12 seconds.” Omit `duration` if it is unavailable.

## Localize the summary

```html
<ki-reasoning
  lang="es"
  status="done"
  duration="1000"
  thinking-label="Pensando…"
  done-label="Listo"
  singular-duration-label="Pensó durante {seconds} segundo"
  duration-label="Pensó durante {seconds} segundos"
>
  <ol>
    <li>Revisar los datos de entrada.</li>
  </ol>
</ki-reasoning>
```

## Report disclosure changes in a guarded surface

Declare the action in the surface and reference it on the disclosure. The
renderer binds it to the catalog's `ki-toggle` event.

```json
{
  "version": 1,
  "actions": ["record-plan-toggle"],
  "root": {
    "component": "ki-reasoning",
    "props": { "status": "done", "duration": 12000 },
    "action": "record-plan-toggle",
    "slots": { "": ["Check the inputs and compare the outcomes."] }
  }
}
```

## Custom-elements entry point

```ts
import { defineCustomElement } from '@kimen/elements/ki-reasoning';

defineCustomElement();
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-reasoning`: the default, only the tokens ki-reasoning needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `done-label` (string, default 'Thought'): Summary text when done and elapsed time is unavailable.
- `duration` (number | undefined): Optional elapsed milliseconds. Done displays finite, nonnegative values rounded to seconds.
- `duration-label` (string, default 'Thought for {seconds} seconds'): Summary template for zero or multiple elapsed seconds. The {seconds} placeholder receives the rounded time.
- `open` (boolean, default false): Whether the disclosure shows its steps. Native toggles update this reflected property.
- `singular-duration-label` (string, default 'Thought for {seconds} second'): Summary template for one elapsed second. The {seconds} placeholder receives the rounded time.
- `status` ("done" | "thinking", default 'thinking'): Use thinking while steps arrive and done once the assistant finishes.
- `thinking-label` (string, default 'Thinking…'): Summary text while the assistant is thinking.

## Slots

- (default): Supporting content shown when expanded, such as an ordered list of steps supplied by the application.

## Parts

- `body`: The slotted content area with the inline-start rule.
- `summary`: The native disclosure control that shows the current status.

## Events

- `ki-toggle` (CustomEvent<KiReasoningToggleDetail>): Emitted after a native disclosure toggle. Setting open from the application is silent.

## Methods

None.

## CSS custom properties

- `--ki-button-border-width`: Border width (1px when enabled), drawn inside the padding so the label stays in place. Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-secondary-neutral-active-bg`: Fill of a pressed secondary neutral button. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-hover-bg`: Fill of the neutral secondary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-bg`: Resting fill of the neutral secondary button. Onmars v2 uses white. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-border`: Top and inline border color of the neutral secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-padding-inline`: Border-inclusive inline inset at sm (8px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-md)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-reasoning-backdrop-filter`: Complete filter behind the disclosure. None keeps the backdrop clear. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-reasoning-bg`: Fill behind the disclosure summary and its steps. Default: `var(--ki-surface-transparent)`.
- `--ki-reasoning-bg-image`: Optional image painted over the disclosure fill. Default: `var(--ki-surface-image-none)`.
- `--ki-reasoning-body-gap`: Block spacing between the summary and the step content. Default: `var(--ki-layout-spacing-md)`.
- `--ki-reasoning-body-indent`: Inline spacing between the rule and the content. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-reasoning-border`: Ink of the decorative rule at the inline start of the steps. Default: `var(--ki-outline-med-em)`.
- `--ki-reasoning-border-width`: Width of the steps rule. Default: `var(--ki-activity-size-stroke)`.
- `--ki-reasoning-fg`: Medium-emphasis ink for the disclosure summary and its steps. Default: `var(--ki-text-supporting)`.
- `--ki-reasoning-list-indent`: Inline space for markers on a slotted list. Default: `var(--ki-layout-spacing-5xl)`.
- `--ki-reasoning-shimmer-duration`: Period of the thinking shimmer. Default: `var(--ki-motion-duration-activity-pulse)`.
- `--ki-reasoning-shimmer-easing`: Easing into and out of the thinking highlight. Default: `var(--ki-motion-easing-activity-pulse)`.
- `--ki-reasoning-shimmer-fg`: Readable highlight at the midpoint of the thinking shimmer. Default: `var(--ki-text-high-em)`.
- `--ki-reasoning-summary-gap`: Space between the summary text and glyphs and between separate step blocks. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
