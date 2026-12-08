# ki-step

> One authored step in a Stepper.

## When to use

Place directly inside ki-stepper in task order. Its default slot
is the step label and its properties describe the step to the owning list.

## When not to use

Standalone or with extra interactive controls in the label.
For static pages, search engines and agents, use `<a href="#account">Account</a>`
as the direct step label. The anchor owns the destination and its attributes.

## Examples

# Step examples

Place each step directly inside a `ki-stepper`. Use plain text or passive
inline markup for the label and `description` for supporting text.

```html
<ki-stepper label="Checkout progress" orientation="vertical">
  <ki-step state="done" href="/checkout/address">Address</ki-step>
  <ki-step state="current" description="Confirm the billing address.">Billing</ki-step>
  <ki-step>Review</ki-step>
</ki-stepper>
```

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Use a direct anchor in the default slot. The anchor’s destination takes precedence over the step’s `href`. Its own `aria-current` is preserved, and `state` still controls the progress marker and current-step summary. The completed step’s `href` attribute form links after registration. Open the disclosure in a compact stepper to reach the link after registration.

Use the step label as the link text. The stepper supplies the state text after the link. Keep native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-stepper label="Workspace setup" orientation="vertical">
  <ki-step state="done">
    <a href="/setup/account">Account</a>
  </ki-step>
  <ki-step state="current">Review</ki-step>
</ki-stepper>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-step`: the default, only the tokens ki-step needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `description` (string | undefined): Optional supporting text displayed below the label.
- `href` (string | undefined, URL): Destination for a completed step. Omit for a passive step. Links after registration. A direct label anchor takes precedence.
- `state` ("current" | "done" | "error" | "upcoming", default 'upcoming'): The step's progress state. Mark the active step as current.

## JavaScript properties

None.

## Slots

- (default): The visible label. Use a direct native anchor for navigation, or passive text and markup.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-elevation-none`: Flat surfaces carry no resting shadow. Default: `0 0 #0000`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-stepper-label-bg`: Default backing of a step label. Default: `var(--ki-surface-transparent)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
