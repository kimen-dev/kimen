# ki-rating

> Displays a score or collects one choice on a small rating scale.

## When to use

Show an average review score in readonly mode or ask people to rate
an answer, experience, or product on a small scale.

## When not to use

Use message actions for yes/no feedback and a slider for a
continuous or large numeric range.

## Examples

# Rating usage

## Display a review average

```html
<ki-rating readonly label="Average review score" value="4.3"></ki-rating>
```

The text reads 4.3. The glyphs fill to 4.5 and assistive technology receives one image named “Rated 4.3 out of 5”.

Use the default neutral tone alongside other content.

## Collect answer feedback

Use `tone="primary"` when the rating is the focus of the view.

```html
<form>
  <ki-rating
    label="How useful was this answer?"
    tone="primary"
    name="usefulness"
    precision="0.5"
    required
  ></ki-rating>
  <button>Submit feedback</button>
</form>
```

A choice of 2.5 submits as `usefulness=2.5`. A form reset restores the starting value. Subscribe to `ki-change` for a user's changed choice and read its numeric `detail.value`.

## Use a different glyph

```js
import '@kimen/elements/icons/heart';
```

```html
<ki-rating
  label="How much did you enjoy the experience?"
  icon-name="heart"
  option-singular-label="{value} heart"
  option-label="{value} hearts"
></ki-rating>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-rating`: the default, only the tokens ki-rating needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `controlled` (boolean | undefined, default false): Let the application commit user proposals by writing `value`, for example after saving.
- `disabled` (boolean, default false): Makes an editable rating unavailable and excludes it from form submission.
- `icon-name` (string, default 'star'): Lucide glyph for every step. Use a glyph the page or host has registered; unknown names fall back to star. When you change it, also set option-label and option-singular-label.
- `label` (string, required): Visible question in input mode and accessible context in read-only mode. Always supply it.
- `max` (number, default 5, minimum 1, maximum 10): Highest score and number of glyphs. Use a whole number from 1 to 10.
- `name` (string | undefined): Form field name for a selected editable score.
- `option-label` (string, default '{value} stars'): Accessible name for choices other than one. Use {value} and name the same glyph as icon-name.
- `option-singular-label` (string, default '{value} star'): Accessible name for the choice of one. Use {value} and name the same glyph as icon-name.
- `precision` (number, default 1): Choose 1 for whole steps or 0.5 for half steps. Other inputs use whole steps.
- `rated-label` (string, default 'Rated {value} out of {max}'): Accessible name pattern for the read-only image. Use {value} and {max} for the scores.
- `readonly` (boolean, default false): Displays a score without editing or submitting it.
- `required` (boolean, default false): Requires an editable score before the form can be submitted.
- `required-message` (string, default 'Select a rating.'): Validation message for an unanswered required rating.
- `score-label` (string, default '{value} of {max}'): Visible score pattern in input mode. Use {value} and {max} for the scores.
- `tone` ("neutral" | "primary", default 'neutral'): Neutral by default. Use primary for a featured rating.
- `value` (number, default 0, minimum 0, maximum 10): Current score. Zero means unanswered in input mode. Editable scores use the nearest allowed step. Read-only scores retain their decimal precision.

## JavaScript properties

None.

## Slots

None.

## Parts

- `choice`: Native radio target for one selectable score.
- `glyph`: Decorative artwork for one rating step.
- `label`: Visible question above the editable scale.
- `scale`: Read-only score image or editable radio group.
- `score`: Visible numeric score.

## Events

- `ki-activate` (CustomEvent<{ current: number; proposed: number }>): Reports the committed and proposed scores on every user activation, including repeats. Use a repeat to request clearing, then write zero when accepted. Fires before any automatic commit. Programmatic writes and form resets are silent.
- `ki-change` (CustomEvent<{ value: number }>): Fires once when a person changes the selection. The detail contains the numeric value.

## Methods

None.

## Other CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-input-disabled-label-fg`: color used by the input component for disabled label foreground. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-rating-gap`: Space between rating glyphs or targets. Default: `var(--ki-layout-spacing-xxs)`.
- `--ki-rating-label-bg`: Backdrop of the visible question. Default: `var(--ki-surface-transparent)`.
- `--ki-rating-label-fg`: Ink of the field label: the one every field label takes. Default: onmars `var(--ki-input-rest-label-fg)`, material3 `var(--ki-text-base)`.
- `--ki-rating-label-gap`: Space between the question and scale. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-rating-off-bg`: Backdrop of an outlined glyph. Default: `var(--ki-surface-transparent)`.
- `--ki-rating-off-fg`: Ink of an outlined glyph. Default: `var(--ki-outline-control)`.
- `--ki-rating-on-bg`: Backdrop of a filled glyph. Default: `var(--ki-surface-transparent)`.
- `--ki-rating-on-fg`: Ink of a filled glyph. Default: onmars `var(--ki-surface-primary-med-em)`, material3 `var(--ki-text-warning-high-em)`.
- `--ki-rating-primary-on-fg`: Ink of a primary filled glyph. Default: onmars `var(--ki-text-primary-high-em)`, material3 `var(--ki-text-warning-high-em)`.
- `--ki-rating-score-bg`: Backdrop of the visible score. Default: `var(--ki-surface-transparent)`.
- `--ki-rating-score-fg`: Ink of the visible score. Default: `var(--ki-text-supporting)`.
- `--ki-rating-score-gap`: Space between the glyphs and visible score. Default: `var(--ki-layout-spacing-md)`.
- `--ki-rating-size`: Size of a rating glyph. Default: `var(--ki-glyph-size-md)`.
- `--ki-rating-target-radius`: Corners of the interactive target. Default: `var(--ki-control-radius-item)`.
- `--ki-rating-target-size`: Default whole-step target size. Default: `var(--ki-control-size-sm)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | disabled | `--ki-rating-disabled-fg` | onmars `var(--ki-text-low-em)`, material3 `var(--ki-outline-strong)` | Glyph ink while the rating is unavailable. |
| — | — | hover | `--ki-rating-hover-backdrop-filter` | `var(--ki-effect-component-no-backdrop-filter)` | Complete backdrop filter for the hovered choice. |
| — | — | hover | `--ki-rating-hover-bg` | `var(--ki-surface-s2)` | Surface of the choice under the pointer. |
| — | — | hover | `--ki-rating-hover-bg-image` | `var(--ki-surface-image-none)` | Optional image over the hovered choice surface. |
