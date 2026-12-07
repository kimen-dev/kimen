# ki-copy-button

> Copies text to the clipboard and confirms the result in the same button.

## When to use

let a person copy a link, identifier, token or code sample. Supply
a direct value or point to a source in the same document or shadow root.

## When not to use

submit a form, navigate, or trigger an action with no clipboard
write. Use a button or link for those actions.

## Examples

# ki-copy-button examples

## Copy an invite link

This example uses the default quaternary variant.

```html
<ki-copy-button value="https://kimen.dev/i/4f9a" label="Copy invite link"></ki-copy-button>
```

## Copy what a field currently contains

```html
<ki-input id="token-field" label="Token" value="token-4f9a"></ki-input>
<ki-copy-button from="token-field" variant="secondary">Copy token</ki-copy-button>
```

## Copy a code sample with localized feedback

```html
<pre id="install-command"><code>pnpm add @kimen/elements</code></pre>
<ki-copy-button
  from="install-command"
  copied-label="Copiado"
  copy-error-label="No se pudo copiar"
>Copiar comando</ki-copy-button>
```

## Copy a path with a route icon

Register the glyph before mounting the control.

```js
import '@kimen/elements/icons/route';
```

```html
<ki-copy-button value="/status" label="Copy path" icon-name="route"></ki-copy-button>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-copy-button`: the default, only the tokens ki-copy-button needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `copied-label` (string, default 'Copied'): Polite announcement after a successful write. Override for localized interfaces.
- `copy-error-label` (string, default "Couldn't copy"): Polite announcement after a failed write or missing source. Override for localized interfaces.
- `feedback-duration` (number, default 1500, minimum 0): Milliseconds to show feedback after a write settles. Zero keeps the outcome visible until the next result. Invalid values use 1500 ms.
- `from` (string | undefined, ID of another element of the same spec): ID of a source in this button's document or shadow root. A nonempty ID takes precedence over `value`. The source's current string value or its text content is read on activation.
- `icon-name` (string | undefined): Registered Lucide glyph shown before feedback. Defaults to the copy glyph. Import custom glyphs before use.
- `label` (string, default 'Copy'): Accessible name for the icon-only control. Visible slot text supplies the name when present.
- `size` ("lg" | "md" | "sm" | "xl" | "xs", default 'md'): Token-backed button size. Match the size of adjacent controls.
- `value` (string | undefined): Exact clipboard text, including whitespace. Supply it when the text is known directly.
- `variant` ("ghost" | "outline" | "primary" | "quaternary" | "secondary", default 'quaternary'): Button emphasis. Quaternary is the default for tool actions. Choose ghost for a link-like appearance.

## Slots

- (default): Optional visible text, which supplies the accessible name and places the icon at the inline start. Use plain text or non-interactive markup.

## Parts

- `button`: Native copy control with keyboard and pointer activation.
- `icon`: Fixed-size decorative feedback glyph box inside the button.
- `label`: Wrapper around the visible slotted label.

## Events

- `ki-copy` (CustomEvent<{ value: string }>): Fired after a successful clipboard write. The detail carries the exact text copied.
- `ki-copy-error` (CustomEvent<void>): Fired when the source cannot be read or clipboard writing is unavailable or fails.

## Methods

None.

## Other CSS custom properties

- `--ki-button-backdrop-filter`: Complete backdrop filter for button and icon-button variants; none in onmars v2. Default: `var(--ki-effect-component-backdrop-filter)`.
- `--ki-button-border-width`: Border width (1px when enabled), drawn inside the padding so the label stays in place. Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-button-focus-ring-color`: color used by the button component for focus ring color. Default: `var(--ki-focus-ring-color)`.
- `--ki-button-focus-ring-offset`: dimension used by the button component for focus ring offset. Default: `var(--ki-focus-ring-offset)`.
- `--ki-button-focus-ring-shadow`: 3px focus glow. Pair it with the opaque focus indicator. Default: `var(--ki-focus-primary)`.
- `--ki-button-focus-ring-width`: dimension used by the button component for focus ring width. Default: `var(--ki-focus-ring-width)`.
- `--ki-button-font-family`: font family used by the button component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-ghost-danger-hover-bg`: color used by the button component for ghost danger hover background. Default: onmars `light-dark(var(--ki-surface-danger-base-em-alpha),var(--ki-color-danger-500-alpha-1))`, material3 `var(--ki-surface-danger-base-em-alpha)`.
- `--ki-button-ghost-danger-hover-border`: color used by the button component for ghost danger hover border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-danger-hover-fg`: color used by the button component for ghost danger hover foreground. Default: onmars `light-dark(var(--ki-color-danger-800),var(--ki-text-danger-high-em))`, material3 `var(--ki-text-danger-high-em)`.
- `--ki-button-ghost-danger-rest-bg`: color used by the button component for ghost danger rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-ghost-danger-rest-border`: color used by the button component for ghost danger rest border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-danger-rest-fg`: color used by the button component for ghost danger rest foreground. Default: onmars `light-dark(var(--ki-color-danger-800),var(--ki-text-danger-high-em))`, material3 `var(--ki-text-danger-high-em)`.
- `--ki-button-ghost-neutral-active-bg`: Fill of a pressed ghost neutral button. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-button-ghost-neutral-active-border`: Edge of a pressed ghost neutral button. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-neutral-active-fg`: Ink of a pressed ghost neutral button. Default: `var(--ki-text-primary-high-em)`.
- `--ki-button-ghost-neutral-disabled-bg`: color used by the button component for ghost neutral disabled background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-ghost-neutral-disabled-border`: color used by the button component for ghost neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-neutral-disabled-fg`: color used by the button component for ghost neutral disabled foreground. Default: `var(--ki-text-muted)`.
- `--ki-button-ghost-neutral-hover-bg`: color used by the button component for ghost neutral hover background. Default: `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-ghost-neutral-hover-border`: color used by the button component for ghost neutral hover border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-neutral-hover-fg`: color used by the button component for ghost neutral hover foreground. Default: onmars `var(--ki-text-primary-on-primary-light)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-ghost-neutral-rest-bg`: color used by the button component for ghost neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-ghost-neutral-rest-border`: color used by the button component for ghost neutral rest border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-neutral-rest-fg`: color used by the button component for ghost neutral rest foreground. Default: onmars `light-dark(var(--ki-text-primary-on-primary-light),var(--ki-text-primary-high-em))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-ghost-success-hover-bg`: color used by the button component for ghost success hover background. Default: `var(--ki-surface-success-base-em-alpha)`.
- `--ki-button-ghost-success-hover-border`: color used by the button component for ghost success hover border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-success-hover-fg`: color used by the button component for ghost success hover foreground. Default: onmars `light-dark(var(--ki-color-success-800),var(--ki-text-success-high-em))`, material3 `var(--ki-text-success-high-em)`.
- `--ki-button-ghost-success-rest-bg`: color used by the button component for ghost success rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-ghost-success-rest-border`: color used by the button component for ghost success rest border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-success-rest-fg`: color used by the button component for ghost success rest foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-inline-size`: Button and link inline size. Set to 100% to fill the container. Default: `var(--ki-size-layout-fit-content)`.
- `--ki-button-justify-content`: Placement of the button content; start for a card. Default: `center`.
- `--ki-button-label-padding-inline`: 4px inline padding within the label. The layout compensates for it to preserve the configured icon gap. Default: `var(--ki-space-xs)`.
- `--ki-button-lg-font-size`: dimension used by the button component for lg font size. Default: `var(--ki-typography-size-body-2)`.
- `--ki-button-lg-gap`: dimension used by the button component for lg gap. Default: `var(--ki-space-sm)`.
- `--ki-button-lg-height`: dimension used by the button component for lg height. Default: `var(--ki-space-14xl)`.
- `--ki-button-lg-icon-size`: dimension used by the button component for lg icon size. Default: `var(--ki-space-5xl)`.
- `--ki-button-lg-line-height`: dimension used by the button component for lg line height. Default: `var(--ki-typography-line-height-body-2)`.
- `--ki-button-lg-min-target`: dimension used by the button component for lg min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-lg-padding-inline`: Border-inclusive inline inset at lg (12px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-xl)`.
- `--ki-button-lg-radius`: Corner radius for lg buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-lg)`, material3 `var(--ki-radius-round)`.
- `--ki-button-lg-spinner-size`: 20px loading spinner for lg buttons. It takes the place of the button content. Default: `var(--ki-space-5xl)`.
- `--ki-button-md-font-size`: dimension used by the button component for md font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-md-gap`: 6px gap between the icon and label on md buttons. Default: `var(--ki-space-sm)`.
- `--ki-button-md-height`: dimension used by the button component for md height. Default: `var(--ki-space-12xl)`.
- `--ki-button-md-icon-size`: dimension used by the button component for md icon size. Default: `var(--ki-space-4xl)`.
- `--ki-button-md-line-height`: dimension used by the button component for md line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-button-md-min-target`: dimension used by the button component for md min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-md-padding-inline`: Border-inclusive inline inset at md (10px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-lg)`.
- `--ki-button-md-radius`: Corner radius for md buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-md)`, material3 `var(--ki-radius-round)`.
- `--ki-button-md-spinner-size`: 18px loading spinner for md buttons. It takes the place of the button content. Default: `var(--ki-space-4xl)`.
- `--ki-button-padding-block`: Block inset from the outer edge to the content (4px), including the border. Default: `var(--ki-space-xs)`.
- `--ki-button-primary-danger-hover-bg`: Fill of the danger primary button on hover. The overlay supplies the visible hover change. Default: `var(--ki-surface-danger-high-em)`.
- `--ki-button-primary-danger-hover-border`: Top and inline border color of the danger primary button on hover. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-danger-hover-fg`: color used by the button component for primary danger hover foreground. Default: `var(--ki-text-primary-on-danger)`.
- `--ki-button-primary-danger-rest-bg`: Resting fill of the primary danger button. Use a shade that keeps white text at 4.5:1 or higher. Default: `var(--ki-surface-danger-high-em)`.
- `--ki-button-primary-danger-rest-border`: Top and inline border color of the danger primary button at rest. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-danger-rest-fg`: color used by the button component for primary danger rest foreground. Default: `var(--ki-text-primary-on-danger)`.
- `--ki-button-primary-neutral-active-bg`: Fill of a pressed primary neutral button. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-active-border`: Edge of a pressed primary neutral button. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-active-fg`: Ink of a pressed primary neutral button. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-primary-neutral-disabled-bg`: Disabled neutral primary fill. Pair with the disabled foreground for readable text. Default: `var(--ki-surface-disabled-low-em)`.
- `--ki-button-primary-neutral-disabled-border`: color used by the button component for primary neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-disabled-fg`: Disabled neutral primary text color. Pair with the disabled background for readable text. Default: `var(--ki-text-muted)`.
- `--ki-button-primary-neutral-hover-bg`: Fill of the neutral primary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-hover-border`: Top and inline border color of the neutral primary button on hover. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-hover-fg`: color used by the button component for primary neutral hover foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-primary-neutral-rest-bg`: Resting fill of the neutral primary button. Uses the brand color by default. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-rest-border`: Top and inline border color of the neutral primary button at rest. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-rest-fg`: color used by the button component for primary neutral rest foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-primary-success-hover-bg`: Fill of the success primary button on hover. The overlay supplies the visible hover change. Default: `var(--ki-surface-success-high-em)`.
- `--ki-button-primary-success-hover-border`: Top and inline border color of the success primary button on hover. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-success-hover-fg`: color used by the button component for primary success hover foreground. Default: `var(--ki-text-primary-on-success)`.
- `--ki-button-primary-success-rest-bg`: Resting fill of the primary success button. Use a shade that keeps white text at 4.5:1 or higher. Default: `var(--ki-surface-success-high-em)`.
- `--ki-button-primary-success-rest-border`: Top and inline border color of the success primary button at rest. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-success-rest-fg`: color used by the button component for primary success rest foreground. Default: `var(--ki-text-primary-on-success)`.
- `--ki-button-quaternary-danger-hover-bg`: color used by the button component for quaternary danger hover background. Default: onmars `light-dark(var(--ki-surface-danger-base-em-alpha),var(--ki-color-danger-500-alpha-1))`, material3 `var(--ki-surface-danger-base-em-alpha)`.
- `--ki-button-quaternary-danger-hover-border`: Border color of the quaternary danger button on hover. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-danger-high-em)`.
- `--ki-button-quaternary-danger-hover-fg`: color used by the button component for quaternary danger hover foreground. Default: onmars `light-dark(var(--ki-color-danger-800),var(--ki-text-danger-high-em))`, material3 `var(--ki-text-danger-high-em)`.
- `--ki-button-quaternary-danger-rest-bg`: color used by the button component for quaternary danger rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-danger-rest-border`: Border color of the quaternary danger button at rest. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-danger-med-em)`.
- `--ki-button-quaternary-danger-rest-fg`: color used by the button component for quaternary danger rest foreground. Default: onmars `light-dark(var(--ki-color-danger-800),var(--ki-text-danger-high-em))`, material3 `var(--ki-text-danger-high-em)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-active-border`: Edge of a pressed quaternary neutral button. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-button-quaternary-neutral-active-fg`: Ink of a pressed quaternary neutral button. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-disabled-bg`: color used by the button component for quaternary neutral disabled background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-disabled-border`: Border color of the quaternary neutral button when disabled. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-low-em)`.
- `--ki-button-quaternary-neutral-disabled-fg`: Disabled text color of the neutral quaternary button. The color alone signals the disabled state. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-hover-border`: Border color of the quaternary neutral button on hover. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-button-quaternary-neutral-hover-fg`: Neutral quaternary button text color on hover. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-border`: Border color of the quaternary neutral button at rest. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-primary-med-em)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-success-hover-bg`: color used by the button component for quaternary success hover background. Default: `var(--ki-surface-success-base-em-alpha)`.
- `--ki-button-quaternary-success-hover-border`: Border color of the quaternary success button on hover. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-success-high-em)`.
- `--ki-button-quaternary-success-hover-fg`: color used by the button component for quaternary success hover foreground. Default: onmars `light-dark(var(--ki-color-success-800),var(--ki-text-success-high-em))`, material3 `var(--ki-text-success-high-em)`.
- `--ki-button-quaternary-success-rest-bg`: color used by the button component for quaternary success rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-success-rest-border`: Border color of the quaternary success button at rest. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-success-med-em)`.
- `--ki-button-quaternary-success-rest-fg`: color used by the button component for quaternary success rest foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-secondary-danger-hover-bg`: color used by the button component for secondary danger hover background. Default: `var(--ki-surface-danger-low-em)`.
- `--ki-button-secondary-danger-hover-border`: Top and inline border color of the danger secondary button on hover. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-danger-hover-fg`: color used by the button component for secondary danger hover foreground. Default: `var(--ki-text-danger-high-em)`.
- `--ki-button-secondary-danger-rest-bg`: color used by the button component for secondary danger rest background. Default: `var(--ki-surface-danger-base-em)`.
- `--ki-button-secondary-danger-rest-border`: Top and inline border color of the danger secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-danger-rest-fg`: color used by the button component for secondary danger rest foreground. Default: `var(--ki-text-danger-high-em)`.
- `--ki-button-secondary-neutral-active-bg`: Fill of a pressed secondary neutral button. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-active-border`: Edge of a pressed secondary neutral button. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-active-fg`: Ink of a pressed secondary neutral button. Default: `var(--ki-text-high-em)`.
- `--ki-button-secondary-neutral-disabled-bg`: color used by the button component for secondary neutral disabled background. Default: `var(--ki-surface-disabled-low-em)`.
- `--ki-button-secondary-neutral-disabled-border`: color used by the button component for secondary neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-disabled-fg`: color used by the button component for secondary neutral disabled foreground. Default: `var(--ki-text-muted)`.
- `--ki-button-secondary-neutral-hover-bg`: Fill of the neutral secondary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-hover-border`: Top and inline border color of the neutral secondary button on hover. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-hover-fg`: Neutral secondary button text color on hover. Default: `var(--ki-text-high-em)`.
- `--ki-button-secondary-neutral-rest-bg`: Resting fill of the neutral secondary button. Onmars v2 uses white. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-border`: Top and inline border color of the neutral secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-rest-fg`: Neutral secondary button text color at rest. Default: `var(--ki-text-high-em)`.
- `--ki-button-secondary-success-hover-bg`: color used by the button component for secondary success hover background. Default: `var(--ki-surface-success-low-em)`.
- `--ki-button-secondary-success-hover-border`: Top and inline border color of the success secondary button on hover. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-success-hover-fg`: color used by the button component for secondary success hover foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-secondary-success-rest-bg`: color used by the button component for secondary success rest background. Default: `var(--ki-surface-success-base-em)`.
- `--ki-button-secondary-success-rest-border`: Top and inline border color of the success secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-success-rest-fg`: color used by the button component for secondary success rest foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-gap`: 6px gap between the icon and label on sm buttons. Default: `var(--ki-space-sm)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-icon-size`: dimension used by the button component for sm icon size. Default: `var(--ki-space-3xl)`.
- `--ki-button-sm-line-height`: dimension used by the button component for sm line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-button-sm-min-target`: dimension used by the button component for sm min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-sm-padding-inline`: Border-inclusive inline inset at sm (8px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-md)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-sm-spinner-size`: 16px loading spinner for sm buttons. It takes the place of the button content. Default: `var(--ki-space-3xl)`.
- `--ki-button-spinner-duration`: duration used by the button and icon button components for one turn of the loading spinner (spec 046 D5: the ki-progress indeterminate period). Applied only under prefers-reduced-motion: no-preference. Default: `1600ms`.
- `--ki-button-spinner-stroke-width`: dimension used by the button and icon button components for the loading spinner stroke (spec 046 D5: the circular ki-progress ring, drawn with a non-scaling stroke of this width). Default: `var(--ki-space-xxs)`.
- `--ki-button-tertiary-active-shadow`: Shadow of a pressed tertiary button. Default: onmars `var(--ki-effect-component-secondary-default-shadow)`, material3 `0px 1px 2px 0px light-dark(var(--ki-color-black-24),var(--ki-color-black-32)),0px 2px 6px 2px light-dark(var(--ki-color-black-8),var(--ki-color-black-24))`.
- `--ki-button-tertiary-danger-hover-bg`: Tertiary alias of the secondary danger hover background. Default: onmars `var(--ki-surface-danger-low-em)`, material3 `var(--ki-surface-s1)`.
- `--ki-button-tertiary-danger-hover-border`: Top and inline border color of the danger tertiary button on hover. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-danger-hover-fg`: color used by the button component for tertiary danger hover foreground. Default: `var(--ki-text-danger-high-em)`.
- `--ki-button-tertiary-danger-rest-bg`: Tertiary alias of the secondary danger rest background. Default: onmars `var(--ki-surface-danger-base-em)`, material3 `var(--ki-surface-s0)`.
- `--ki-button-tertiary-danger-rest-border`: Top and inline border color of the danger tertiary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-danger-rest-fg`: color used by the button component for tertiary danger rest foreground. Default: `var(--ki-text-danger-high-em)`.
- `--ki-button-tertiary-disabled-shadow`: value used by the button component for tertiary disabled shadow. Default: `none`.
- `--ki-button-tertiary-hover-overlay`: Hover overlay for neutral tertiary buttons, shared with secondary by default. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-transparent-inverse)`.
- `--ki-button-tertiary-hover-shadow`: Hover shadow for tertiary buttons. Default: onmars `var(--ki-effect-component-secondary-hover-shadow)`, material3 `0px 1px 3px 0px light-dark(var(--ki-color-black-24),var(--ki-color-black-32)),0px 4px 8px 3px light-dark(var(--ki-color-black-8),var(--ki-color-black-24))`.
- `--ki-button-tertiary-neutral-active-bg`: Fill of a pressed tertiary neutral button. Default: onmars `var(--ki-surface-special-secondary-alpha-base)`, material3 `var(--ki-surface-s2)`.
- `--ki-button-tertiary-neutral-active-border`: Edge of a pressed tertiary neutral button. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-neutral-active-fg`: Ink of a pressed tertiary neutral button. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-tertiary-neutral-disabled-bg`: color used by the button component for tertiary neutral disabled background. Default: `var(--ki-surface-disabled-low-em)`.
- `--ki-button-tertiary-neutral-disabled-border`: color used by the button component for tertiary neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-tertiary-neutral-disabled-fg`: color used by the button component for tertiary neutral disabled foreground. Default: `var(--ki-text-muted)`.
- `--ki-button-tertiary-neutral-hover-bg`: Tertiary alias of the secondary neutral hover background. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `var(--ki-surface-s1)`.
- `--ki-button-tertiary-neutral-hover-border`: Top and inline border color of the neutral tertiary button on hover. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-neutral-hover-fg`: Tertiary alias of the secondary neutral hover foreground. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-tertiary-neutral-rest-bg`: Tertiary alias of the secondary neutral rest background. Default: onmars `var(--ki-surface-special-secondary-alpha-base)`, material3 `var(--ki-surface-s0)`.
- `--ki-button-tertiary-neutral-rest-border`: Top and inline border color of the neutral tertiary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-neutral-rest-fg`: Tertiary alias of the secondary neutral rest foreground. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-tertiary-rest-border-bottom`: Bottom border color of tertiary buttons. Default: onmars `var(--ki-outline-secondary-button-bottom)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-rest-shadow`: Resting shadow of tertiary buttons. Material 3 supplies its own effect. Default: onmars `var(--ki-effect-component-secondary-default-shadow)`, material3 `0px 1px 2px 0px light-dark(var(--ki-color-black-24),var(--ki-color-black-32)),0px 2px 6px 2px light-dark(var(--ki-color-black-8),var(--ki-color-black-24))`.
- `--ki-button-tertiary-success-hover-bg`: Tertiary alias of the secondary success hover background. Default: onmars `var(--ki-surface-success-low-em)`, material3 `var(--ki-surface-s1)`.
- `--ki-button-tertiary-success-hover-border`: Top and inline border color of the success tertiary button on hover. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-success-hover-fg`: color used by the button component for tertiary success hover foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-tertiary-success-rest-bg`: Tertiary alias of the secondary success rest background. Default: onmars `var(--ki-surface-success-base-em)`, material3 `var(--ki-surface-s0)`.
- `--ki-button-tertiary-success-rest-border`: Top and inline border color of the success tertiary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-tertiary-success-rest-fg`: color used by the button component for tertiary success rest foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-text-align`: Alignment of the label lines. Default: `center`.
- `--ki-button-toggle-radius`: Rounded rectangle shape for an unselected text toggle button. Default: `var(--ki-radius-component-md)`.
- `--ki-button-toggle-selected-radius`: Pill shape for a selected text toggle button. Default: `var(--ki-radius-round)`.
- `--ki-button-toggle-unselected-hover-overlay`: Hover wash for unselected filled and quiet toggles. Default: `var(--ki-surface-hover-overlay-inverse)`.
- `--ki-button-xl-font-size`: dimension used by the button component for xl font size. Default: `var(--ki-typography-size-title-2)`.
- `--ki-button-xl-gap`: 8px gap between the icon and label on xl buttons. Default: `var(--ki-space-md)`.
- `--ki-button-xl-height`: dimension used by the button component for xl height. Default: `var(--ki-space-16xl)`.
- `--ki-button-xl-icon-size`: dimension used by the button component for xl icon size. Default: `var(--ki-space-7xl)`.
- `--ki-button-xl-line-height`: dimension used by the button component for xl line height. Default: `var(--ki-typography-line-height-title-2)`.
- `--ki-button-xl-min-target`: dimension used by the button component for xl min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-xl-padding-inline`: Border-inclusive inline inset at xl (14px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xl-radius`: Corner radius for xl buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xl-spinner-size`: 24px loading spinner for xl buttons. It takes the place of the button content. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-gap`: 4px gap between the icon and label on xs buttons. Default: `var(--ki-space-xs)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xs-line-height`: dimension used by the button component for xs line height (caption_2 16px, the same height as caption_1). Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-button-xs-min-target`: dimension used by the button component for xs min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-padding-inline`: Border-inclusive inline inset at xs (6px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-sm)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xs-spinner-size`: 14px loading spinner for xs buttons. It takes the place of the button content. Default: `var(--ki-space-2xl)`.
- `--ki-copy-button-success-bg`: Contrast ground for the success glyph on filled primary copy buttons. Default: `var(--ki-surface-success-low-em)`.
- `--ki-copy-button-success-fg`: Confirmation check ink. Default: `var(--ki-text-success-high-em)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | error | `--ki-copy-button-error-bg` | `var(--ki-surface-danger-low-em)` | Contrast ground for the error glyph on filled primary copy buttons. |
| — | — | error | `--ki-copy-button-error-fg` | `var(--ki-text-danger-high-em)` | Copy failure glyph ink. |
| ghost | — | rest | `--ki-button-ghost-rest-shadow` | `none` | value used by the button component for ghost rest shadow. |
| ghost | — | active | `--ki-button-ghost-active-shadow` | `none` | Shadow of a pressed ghost button. |
| ghost | — | disabled | `--ki-button-ghost-disabled-shadow` | `none` | value used by the button component for ghost disabled shadow. |
| ghost | — | hover | `--ki-button-ghost-hover-shadow` | `none` | value used by the button component for ghost hover shadow. |
| ghost | — | selected | `--ki-button-ghost-selected-bg` | onmars `var(--ki-text-primary-high-em)`, material3 `var(--ki-surface-primary-high-em)` | Background of the selected ghost button toggle. |
| ghost | — | selected | `--ki-button-ghost-selected-fg` | `var(--ki-text-primary-on-primary)` | Foreground of the selected ghost button toggle. |
| outline | — | rest | `--ki-button-outline-rest-bg` | `var(--ki-surface-transparent)` | Background of the outline variant at rest. |
| outline | — | rest | `--ki-button-outline-rest-border` | onmars `var(--ki-outline-control-hover)`, material3 `var(--ki-outline-control)` | Visible outline of the outline variant at rest. |
| outline | — | rest | `--ki-button-outline-rest-fg` | `var(--ki-text-high-em)` | Foreground of the outline variant at rest. |
| outline | — | hover | `--ki-button-outline-hover-bg` | onmars `var(--ki-surface-s1)`, material3 `var(--ki-surface-s2)` | Background of the hovered outline variant. |
| outline | — | hover | `--ki-button-outline-hover-border` | `var(--ki-outline-control-hover)` | Border of the hovered outline variant. |
| outline | — | hover | `--ki-button-outline-hover-fg` | `var(--ki-text-high-em)` | Ink of the hovered outline variant. |
| outline | — | selected | `--ki-button-outline-selected-bg` | `var(--ki-surface-inverse-white)` | Background of the selected outline button toggle. |
| outline | — | selected | `--ki-button-outline-selected-border` | `var(--ki-outline-none)` | Border of the selected outline toggle. |
| outline | — | selected | `--ki-button-outline-selected-fg` | `var(--ki-text-inverse-black)` | Foreground of the selected outline button toggle. |
| primary | — | rest | `--ki-button-primary-rest-border-bottom` | onmars `var(--ki-outline-primary-button-bottom)`, material3 `var(--ki-outline-none)` | Bottom border color of primary buttons. Transparent in Onmars v2. |
| primary | — | rest | `--ki-button-primary-rest-shadow` | `var(--ki-effect-component-primary-default-shadow)` | Resting shadow for primary buttons. |
| primary | — | active | `--ki-button-primary-active-overlay` | `var(--ki-state-layer-pressed)` | Pressed overlay on primary buttons. Use a stronger wash than hover so pressing stays visible with reduced motion. |
| primary | — | active | `--ki-button-primary-active-shadow` | `var(--ki-effect-component-primary-default-shadow)` | Shadow of a pressed primary button. |
| primary | — | disabled | `--ki-button-primary-disabled-shadow` | `none` | value used by the button component for primary disabled shadow. |
| primary | — | hover | `--ki-button-primary-hover-overlay` | onmars `var(--ki-surface-hover-overlay)`, material3 `var(--ki-state-layer-hover)` | Lightening overlay on hovered primary buttons. |
| primary | — | hover | `--ki-button-primary-hover-shadow` | `var(--ki-effect-component-primary-hover-shadow)` | Hover shadow for primary buttons. |
| primary | — | selected | `--ki-button-primary-selected-bg` | `var(--ki-surface-primary-med-em)` | Background of the selected primary button toggle. |
| primary | — | selected | `--ki-button-primary-selected-fg` | `var(--ki-text-primary-on-primary)` | Foreground of the selected primary button toggle. |
| quaternary | — | rest | `--ki-button-quaternary-rest-shadow` | `none` | value used by the button component for quaternary rest shadow. |
| quaternary | — | active | `--ki-button-quaternary-active-shadow` | `none` | Shadow of a pressed quaternary button. |
| quaternary | — | disabled | `--ki-button-quaternary-disabled-shadow` | `none` | value used by the button component for quaternary disabled shadow. |
| quaternary | — | hover | `--ki-button-quaternary-hover-shadow` | `none` | value used by the button component for quaternary hover shadow. |
| quaternary | — | selected | `--ki-button-quaternary-selected-bg` | `var(--ki-surface-primary-high-em)` | Background of the selected quaternary button toggle. |
| quaternary | — | selected | `--ki-button-quaternary-selected-fg` | `var(--ki-text-primary-on-primary)` | Foreground of the selected quaternary button toggle. |
| secondary | — | rest | `--ki-button-secondary-rest-border-bottom` | onmars `var(--ki-outline-secondary-button-bottom)`, material3 `var(--ki-outline-none)` | Bottom border color of secondary buttons. |
| secondary | — | rest | `--ki-button-secondary-rest-shadow` | `var(--ki-effect-component-secondary-default-shadow)` | Resting shadow for secondary buttons. |
| secondary | — | active | `--ki-button-secondary-active-overlay` | onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-state-layer-pressed)` | Pressed overlay on secondary buttons. Onmars uses a stronger darkening wash than hover in light mode (5% versus 3%). |
| secondary | — | active | `--ki-button-secondary-active-shadow` | `var(--ki-effect-component-secondary-default-shadow)` | Shadow of a pressed secondary button. |
| secondary | — | disabled | `--ki-button-secondary-disabled-shadow` | `none` | value used by the button component for secondary disabled shadow. |
| secondary | — | hover | `--ki-button-secondary-hover-overlay` | onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-state-layer-hover)` | Darkening overlay on hovered secondary buttons. |
| secondary | — | hover | `--ki-button-secondary-hover-shadow` | `var(--ki-effect-component-secondary-hover-shadow)` | Hover shadow for secondary buttons. |
| secondary | — | selected | `--ki-button-secondary-selected-bg` | `var(--ki-surface-secondary-med-em)` | Background of the selected secondary button toggle. |
| secondary | — | selected | `--ki-button-secondary-selected-fg` | `var(--ki-text-primary-on-secondary)` | Foreground of the selected secondary button toggle. |
