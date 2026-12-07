# ki-alert

> A persistent inline status message with token-backed tone semantics.

## When to use

show a persistent inline message about the state of a page or
section, such as a failed save, completed operation, or service notice, that
remains until the condition is resolved or the person dismisses it. Express
severity with `tone`, never custom styling.

## When not to use

transient confirmations that expire on their own belong to
`ki-toast`, raised into a `ki-toaster`; tiny status descriptors attached to
another element belong to `ki-badge`; blocking decisions belong to
`ki-dialog`; inline field-level validation belongs to the form control.

Assistive technology note: alerts that must be announced should be inserted
dynamically, or re-shown by clearing `dismissed`; alerts present at initial
page load are exposed with their role but platform announcement is not
guaranteed.

Every non-neutral alert draws its tone's glyph in the icon frame (`info`,
`circle-check`, `triangle-alert`, `octagon-alert`) unless an icon is slotted.

## Examples

`tone` sets the token-backed colors and the live-region urgency — `danger` and `warning` expose `role="alert"`, every other value `role="status"`:

```html
<ki-alert tone="success">Your changes were saved.</ki-alert>
<ki-alert tone="danger">Payment failed. Update your billing details.</ki-alert>
```

An optional `heading` adds emphasized text inside the live region; it is a `strong` element, never a document heading:

```html
<ki-alert tone="warning" heading="Storage almost full">
  You are using 92% of your plan.
</ki-alert>
```

`dismissible` renders the alert's only tab stop; user dismissal reflects `dismissed` and fires a composed `ki-dismiss` (programmatic `dismissed` writes stay silent, and clearing the attribute re-shows the alert):

```html
<ki-alert tone="danger" heading="Save failed" dismissible>
  Your changes could not be saved. Retry or copy your work elsewhere.
</ki-alert>
```

`dismiss-label` overrides the dismiss button's accessible name — the default `Dismiss` is the component's only built-in user-visible string, so localize it whenever the document language is not English:

```html
<ki-alert lang="es" tone="info" dismissible dismiss-label="Descartar">
  Mantenimiento programado el sábado desde las 02:00 UTC.
</ki-alert>
```

The `icon` slot takes a decorative glyph in a round, tone-colored frame beside the text. Every non-neutral tone provides a default Lucide glyph (`info`, `circle-check`, `triangle-alert`, `octagon-alert`). Slot an icon to replace that glyph or to give a neutral alert one. Slot `size="sm"` buttons into `actions` to align them below the message, outside the live region. Set `dismissed` from an action to hide the alert and move focus to the next control.

```html
<ki-alert tone="warning" heading="Session ending" dismissible>
  <svg slot="icon" viewBox="0 0 20 20" aria-hidden="true">
    <path fill="currentColor" d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.75 4v4.5h-1.5V6h1.5Zm-.75 8.25a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
  </svg>
  Your session expires in one minute. Choose Stay signed in to keep working.
  <ki-button slot="actions" type="button" variant="secondary" size="sm">Sign out</ki-button>
  <ki-button slot="actions" type="button" variant="primary" size="sm">Stay signed in</ki-button>
</ki-alert>
```

Use `layout="stacked"` to place the icon above the text.

```html
<ki-alert layout="stacked" tone="info" heading="Scheduled maintenance">
  Your dashboard will be unavailable on Sunday morning.
</ki-alert>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-alert`: the default, only the tokens ki-alert needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `dismiss-label` (string, default 'Dismiss'): Accessible name for the dismiss button. Override for localization; the default English string is the component's only built-in user-visible text. When to use: provide a localized action name whenever the document language is not English. When NOT to use: do not put the alert message here; use the default slot.
- `dismissed` (boolean, default false): Reflected dismissed state. User dismissal sets it; applications may also set or clear it. While true, the host remains in the document but renders no alert subtree and leaves the accessibility tree. Clearing it re-shows the alert and creates a dynamic live-region appearance. When to use: persist or restore acknowledgement state from application data. When NOT to use: do not listen for programmatic changes as dismissal events; `ki-dismiss` is only for user activation.
- `dismissible` (boolean, default false): Renders one native dismiss button when true. The button sits outside the live-region boundary, so its accessible name is not announced as part of the alert message. When false, the alert adds no tab stop. When to use: allow a person to acknowledge and clear a persistent message. When NOT to use: do not use dismissible for auto-expiring messages; those belong to `ki-toast`.
- `heading` (string | undefined): Optional emphasized text rendered before the message inside the live region. Empty strings render no heading. The heading is a `strong` element, not a document heading, so it never changes page outline. When to use: add a short label when it helps identify the status message. When NOT to use: do not use heading for page structure; use a real heading outside the alert when the document needs one.
- `layout` ("inline" | "stacked", default 'inline'): Layout of the icon relative to the text. Use `stacked` to place it above the text.
- `tone` ("danger" | "info" | "neutral" | "success" | "warning" | string & {}, default 'neutral'): Semantic intent for visual styling and live-region urgency. `danger` and `warning` expose `role="alert"`; `neutral`, `success`, `info`, absent, and unrecognized values expose `role="status"`. Unknown values keep rendering and fall back to the neutral token matrix by CSS construction. When to use: choose the tone that describes the page or section state. When NOT to use: do not use tone for layout, density, or filled-vs-outlined styling; those are token/theme decisions.

## Slots

- (default): Message body. It lives inside the live-region boundary.
- `actions`: Optional responses in a row below the message, aligned with the text, outside the live region. Slot `size="sm"` buttons. The alert never activates them and an action does not dismiss the alert; the application does, by setting `dismissed`. When NOT to use: a response the person cannot skip belongs in `ki-dialog`.
- `icon`: Decorative glyph in a round, tone-colored frame beside the text by default or above it with `layout="stacked"`. Hidden from assistive technology: it never carries meaning the heading and message lack. Without one, a non-neutral alert draws its tone's default glyph. When to use: replace the default glyph, or give a neutral alert one. When NOT to use: never as the only cue for the message.

## Parts

- `actions`: Row around the `actions` slot, rendered only when it holds content.
- `alert`: Outer shell around the card: padding, radius, wash and blur.
- `card`: Card holding the icon, text, actions and dismiss control: tone background, border, radius, padding and elevation.
- `dismiss`: Native dismiss button, rendered only when dismissible.
- `heading`: Optional emphasized heading, rendered only when non-empty.
- `icon`: Round frame around the `icon` slot, rendered when it holds content or the tone draws a default glyph.
- `message`: Message body wrapper around the default slot.

## Events

- `ki-dismiss` (CustomEvent<null>): Fired once after the user dismisses the alert — emitted after the alert is hidden and focus has been handed to the next control. `detail` is `null` and the event is not cancelable (the alert is already gone when it runs). When to use: record acknowledgement, or advance an application flow after a user closes the alert. When NOT to use: do not treat it as a veto point, and do not expect it for programmatic `dismissed` changes — it fires only for user activation.

## Methods

None.

## CSS custom properties

- `--ki-alert-actions-gap`: 12px gap between slotted actions. Default: `var(--ki-space-xl)`.
- `--ki-alert-border-width`: Card border width. Onmars v2 uses a hairline and Material 3 uses 2px. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-xxs)`.
- `--ki-alert-card-shadow`: Elevation shadow of the card. Onmars v2 and Material 3 keep inline alerts flat. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0 0 0 0 var(--ki-color-transparent-black)`.
- `--ki-alert-danger-bg`: Fill of the danger card. Onmars v2 uses a tint to carry the tone across the card. Default: onmars `var(--ki-surface-danger-tint)`, material3 `var(--ki-surface-danger-low-em)`.
- `--ki-alert-danger-border`: Border color of the danger card. Onmars v2 draws a subtle tinted edge. Default: onmars `var(--ki-outline-danger-low-em)`, material3 `var(--ki-outline-danger-high-em)`.
- `--ki-alert-danger-fg`: Heading and message color on the danger card. Keep at least 4.5:1 against its fill. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-danger-high-em)`.
- `--ki-alert-danger-icon-bg`: Background behind the danger icon, tinted to match the card tone. Default: `var(--ki-surface-danger-tint)`.
- `--ki-alert-danger-icon-fg`: Color of the danger icon. Keep it distinguishable against the icon frame. Default: `var(--ki-text-danger-high-em)`.
- `--ki-alert-dismiss-active-fg`: color used by the alert component for dismiss active foreground. Default: `var(--ki-text-high-em)`.
- `--ki-alert-dismiss-backdrop-filter`: Complete backdrop filter behind the alert dismiss button. Default: `var(--ki-effect-component-backdrop-filter)`.
- `--ki-alert-dismiss-border-width`: 1px outline around the circular dismiss control. Default: `var(--ki-size-border-hairline)`.
- `--ki-alert-dismiss-hover-bg`: Hover overlay on the dismiss control's resting surface. Default: `var(--ki-surface-hover-overlay-inverse)`.
- `--ki-alert-dismiss-hover-fg`: color used by the alert component for dismiss hover foreground. Default: `var(--ki-text-high-em)`.
- `--ki-alert-dismiss-icon-size`: Dismiss glyph size (16px inside a 24px target). Default: `var(--ki-space-3xl)`.
- `--ki-alert-dismiss-press`: Pressed transform of the alert dismiss action. Default: onmars `var(--ki-transform-action-press)`, material3 `var(--ki-transform-control-press)`.
- `--ki-alert-dismiss-radius`: Corner radius of the dismiss control. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-alert-dismiss-rest-fg`: color used by the alert component for dismiss rest foreground. Default: `var(--ki-text-high-em)`.
- `--ki-alert-dismiss-size`: dimension used by the alert component for dismiss size. Default: `var(--ki-space-7xl)`.
- `--ki-alert-focus-ring-color`: color used by the alert component for focus ring color. Default: `var(--ki-focus-ring-color)`.
- `--ki-alert-focus-ring-offset`: dimension used by the alert component for focus ring offset. Default: `var(--ki-focus-ring-offset)`.
- `--ki-alert-focus-ring-shadow`: 3px focus glow. Pair it with the opaque focus indicator. Default: `var(--ki-focus-primary)`.
- `--ki-alert-focus-ring-width`: dimension used by the alert component for focus ring width. Default: `var(--ki-focus-ring-width)`.
- `--ki-alert-font-size`: dimension used by the alert component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-alert-gap`: Gap between the alert's rows: the text and the actions. Default: `var(--ki-space-xl)`.
- `--ki-alert-heading-font-family`: Font family for the alert heading. Override it to give alerts their own heading typeface. Default: `var(--ki-typography-family-heading)`.
- `--ki-alert-heading-font-size`: dimension used by the alert component for heading font size. Default: `var(--ki-typography-size-body-2)`.
- `--ki-alert-heading-font-weight`: Heading font weight (600). Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-alert-icon-gap`: Gap between the inline icon and the text. Default: `var(--ki-space-xl)`.
- `--ki-alert-icon-glyph-size`: 20px glyph inside the alert icon frame. Default: `var(--ki-space-5xl)`.
- `--ki-alert-icon-radius`: Corner radius of the alert icon frame. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-alert-icon-size`: 32px frame around the alert icon. Default: `var(--ki-space-10xl)`.
- `--ki-alert-info-bg`: Fill of the info card. Onmars v2 uses a tint to carry the tone across the card. Default: onmars `var(--ki-surface-info-tint)`, material3 `var(--ki-surface-s3)`.
- `--ki-alert-info-border`: Border color of the info card. Onmars v2 draws a subtle tinted edge. Default: onmars `var(--ki-outline-info-low-em)`, material3 `var(--ki-outline-med-em)`.
- `--ki-alert-info-fg`: Heading and message color on the info card. Keep at least 4.5:1 against its fill. Default: `var(--ki-text-high-em)`.
- `--ki-alert-info-icon-bg`: Background behind the info icon, tinted to match the card tone. Default: `var(--ki-surface-info-tint)`.
- `--ki-alert-info-icon-fg`: Color of the info icon. Keep it distinguishable against the icon frame. Default: `var(--ki-text-info-high-em)`.
- `--ki-alert-inline-icon-glyph-size`: dimension used by the alert component for the inline icon glyph. Default: `var(--ki-space-3xl)`.
- `--ki-alert-inline-icon-size`: dimension used by the alert component for the inline icon frame. Default: `var(--ki-space-7xl)`.
- `--ki-alert-line-height`: dimension used by the alert component for line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-alert-message-line-height`: Message line height (20px at the default 13px text size). The heading uses its own line height. Default: `var(--ki-typography-line-height-para)`.
- `--ki-alert-neutral-bg`: Neutral card fill. Pair with the neutral border for a subtle edge in Onmars. Default: onmars `var(--ki-surface-special-light-s0-dark-s2)`, material3 `var(--ki-surface-s2)`.
- `--ki-alert-neutral-border`: color used by the alert component for the neutral card edge. onmars v2 draws it as the outline.low-em hairline of any flat card (spec 011 A2). Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-med-em)`.
- `--ki-alert-neutral-fg`: Heading and message color on the neutral card. Keep at least 4.5:1 against its fill. Default: `var(--ki-text-high-em)`.
- `--ki-alert-neutral-icon-bg`: Background behind the neutral icon. Onmars matches it to the card fill. Default: onmars `var(--ki-alert-neutral-bg)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-alert-neutral-icon-fg`: Neutral icon color. Onmars uses high-emphasis neutral text color. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-alert-padding-block`: Block padding inside the alert card (12px). Default: `var(--ki-space-xl)`.
- `--ki-alert-padding-inline`: Inline padding inside the alert card (12px). Default: `var(--ki-space-xl)`.
- `--ki-alert-radius`: 16px corner radius of the card inside the separately styled shell. Default: `var(--ki-radius-component-lg)`.
- `--ki-alert-shell-backdrop-filter`: Complete backdrop filter behind the alert shell. Default: `var(--ki-effect-component-backdrop-filter)`.
- `--ki-alert-shell-bg`: Tint on the outer shell. Onmars v2 and Material 3 use a transparent shell. Default: `var(--ki-color-transparent-black)`.
- `--ki-alert-shell-padding`: Padding around the inner card. Onmars v2 and Material 3 set it to zero for a single flat card. Default: `var(--ki-space-zero)`.
- `--ki-alert-shell-radius`: Outer shell radius. For a flat alert, match the card radius. Default: `var(--ki-radius-component-lg)`.
- `--ki-alert-success-bg`: Fill of the success card. Onmars v2 uses a tint to carry the tone across the card. Default: onmars `var(--ki-surface-success-tint)`, material3 `var(--ki-surface-s1)`.
- `--ki-alert-success-border`: Border color of the success card. Onmars v2 draws a subtle tinted edge. Default: onmars `var(--ki-outline-success-low-em)`, material3 `var(--ki-outline-med-em)`.
- `--ki-alert-success-fg`: Heading and message color on the success card. Keep at least 4.5:1 against its fill. Default: `var(--ki-text-high-em)`.
- `--ki-alert-success-icon-bg`: Background behind the success icon, tinted to match the card tone. Default: `var(--ki-surface-success-tint)`.
- `--ki-alert-success-icon-fg`: Color of the success icon. Keep it distinguishable against the icon frame. Default: `var(--ki-text-success-high-em)`.
- `--ki-alert-text-gap`: 4px gap between the heading and message, independent of the outer card gap. Default: `var(--ki-space-xs)`.
- `--ki-alert-warning-bg`: Fill of the warning card. Onmars v2 uses a tint to carry the tone across the card. Default: onmars `var(--ki-surface-warning-tint)`, material3 `var(--ki-surface-s4)`.
- `--ki-alert-warning-border`: Border color of the warning card. Onmars v2 draws a subtle tinted edge. Default: onmars `var(--ki-outline-warning-low-em)`, material3 `var(--ki-outline-high-em)`.
- `--ki-alert-warning-fg`: Heading and message color on the warning card. Keep at least 4.5:1 against its fill. Default: `var(--ki-text-high-em)`.
- `--ki-alert-warning-icon-bg`: Background behind the warning icon, tinted to match the card tone. Default: `var(--ki-surface-warning-tint)`.
- `--ki-alert-warning-icon-fg`: Color of the warning icon. Keep it distinguishable against the icon frame. Default: `var(--ki-text-warning-high-em)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-effect-component-secondary-default-shadow`: Resting secondary surface shadow and inner highlight. Set the shared backdrop filter separately to add blur. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 1px 3px 1px rgba(0,0,0,0.15)`.
- `--ki-motion-distance-sm`: Motion travel distance sm (4px): small slide/settle offsets. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-duration-medium-1`: Medium motion duration 1. Material 3 uses 250ms and Onmars uses 240ms. Default: onmars `var(--ki-duration-moderate)`, material3 `250ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-secondary-button-top`: semantic color for outline secondary button top. Default: onmars `light-dark(rgba(24,22,19,0.14),rgba(255,250,240,0.14))`, material3 `light-dark(var(--ki-color-black-5),var(--ki-color-white-8))`.
- `--ki-surface-special-light-s0-dark-s2`: semantic color for surface special light s0 dark s2. Default: `light-dark(var(--ki-surface-s0),var(--ki-surface-s2))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
