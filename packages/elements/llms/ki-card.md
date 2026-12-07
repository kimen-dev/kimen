# ki-card

> A card surface for grouping related content, with an optional primary link or action.

## When to use

group related media, a title, supporting text and actions into
one scannable surface. Set `href` for navigation or `interactive` for a
declared action. Give a clickable card one text heading in the header
slot and place secondary controls in the body or footer.

## When not to use

as a form field, fieldset, page landmark, section replacement
or nested card. Use a standalone button or link for a control without
supporting content.

## Examples

The four regions — `media`, `header`, default body and `footer`; supply the heading element yourself, because plain text in the `header` slot carries no heading semantics:

```html
<ki-card>
  <svg slot="media" role="img" aria-label="Storage usage over the last 30 days"
       width="160" height="48" viewBox="0 0 160 48">
    <polyline points="4,40 42,31 80,34 118,17 156,8" fill="none" stroke="currentColor" />
  </svg>
  <h3 slot="header">Storage usage</h3>
  <p>Storage usage increased from 62% to 73% this month.</p>
  <ki-button slot="footer" type="button" variant="secondary">View details</ki-button>
</ki-card>
```

Any subset of regions works — a text-only card is valid:

```html
<ki-card>
  <h3 slot="header">Storage almost full</h3>
  <p>You are using 92% of your plan. Consider archiving old projects.</p>
</ki-card>
```

Place independent actions in the `footer` slot.

```html
<ki-card>
  <h3 slot="header">Invite your team</h3>
  <p>Collaborators can review specs and approve merges.</p>
  <ki-button slot="footer" type="button" variant="primary">Invite</ki-button>
  <ki-button slot="footer" type="button" variant="ghost">Later</ki-button>
</ki-card>
```

Use `href` for a primary destination. Use `interactive` to emit the
`ki-activate` action event. Supply a single text heading for either option
and keep secondary controls in their own slot content.

```html
<ki-card href="/incidents/42" variant="outlined">
  <h3 slot="header">Search index rebuild</h3>
  <p>Scheduled for midnight.</p>
  <ki-button slot="footer" type="button" variant="secondary">Bookmark</ki-button>
</ki-card>

<ki-card interactive variant="filled">
  <h3 slot="header">Preview monthly report</h3>
  <p>Review the new report before publishing it.</p>
</ki-card>
```

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Put one direct anchor in the header slot. After registration, a plain click on the card follows the link. Readers can select body text and use footer controls independently. The anchor owns its name, destination and current state. The card’s `href` and `interactive` are superseded. A card with an `href` attribute and a text heading links after registration.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-card variant="outlined">
  <a slot="header" href="/projects" aria-current="page">Projects</a>
  <p>Browse active and archived work.</p>
</ki-card>
```

A generated link sits inside the heading you supply, such as an `h3`. A direct
anchor supplies its own semantics. To expose a level-three heading with an
authored link, put the heading inside the anchor so the anchor stays a direct
child of the card. Load `@kimen/tokens/css/base` so the heading inherits the card title styles.

```html
<ki-card>
  <a slot="header" href="/projects"><h3>Projects</h3></a>
</ki-card>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-card`: the default, only the tokens ki-card needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `href` (string | undefined, URL): Destination for the card's title link. Supply a text heading in the header slot. A nonblank href takes precedence over interactive. Links after registration. A direct header anchor takes precedence.
- `interactive` (boolean | undefined, default false): Gives a titled card a primary button that emits ki-activate. Use href for navigation. Keep other actions in separate controls in the card.
- `variant` ("default" | "elevated" | "filled" | "outlined" | undefined, default 'default'): Surface treatment. Choose elevated for a raised panel, filled for a tinted group or outlined for a bordered surface. Use default to follow the theme's existing card treatment. On web, the host attribute reflects this property.

## Slots

- (default): Body region for supporting text or arbitrary composed content.
- `footer`: Closing region for actions such as `ki-button`; no dedicated actions slot exists in v1.
- `header`: Title region. Use one direct native anchor for static navigation or one text heading when generating the trigger.
- `media`: Leading visual region for an image, video or illustration. For static pages, search engines and agents, use a direct `<a slot="header" href="/project">Project</a>`. Plain surface clicks follow the link. Body text remains selectable and footer controls act independently. The authored anchor owns navigation and current state, taking precedence over href and interactive.

## Parts

- `body`: Body region wrapper around the default slot.
- `card`: Card surface: background, border, radius, elevation and region gap.
- `footer`: Footer region wrapper.
- `header`: Header region wrapper.
- `media`: Media region wrapper.
- `trigger`: Native link or action button in a clickable card’s heading.

## Events

- `ki-activate` (CustomEvent<void>): Fires once when the user activates an action card by pointer or keyboard.

## Methods

None.

## Other CSS custom properties

- `--ki-card-backdrop-filter`: Complete card backdrop filter, off by default. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-card-bg`: Card background. Keep it distinct from the inset media surface. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-card-bg-image`: Optional decorative image over the card background. Default: `var(--ki-surface-image-none)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-border-color`: Card border color. Set the border width to show an edge. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-none)`.
- `--ki-card-border-width`: dimension used by the card component for border width. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-card-elevated-bg`: Raised card background. Default: `var(--ki-surface-s1)`.
- `--ki-card-elevated-fg`: Text on the elevated card background. Default: `var(--ki-text-high-em)`.
- `--ki-card-elevated-shadow`: Resting shadow for an elevated card. Default: `var(--ki-elevation-e1)`.
- `--ki-card-elevation`: Resting card shadow. Raise it to lift the card off the page. Default: onmars `var(--ki-elevation-none)`, material3 `var(--ki-elevation-e1)`.
- `--ki-card-fg`: color used by the card component for foreground. Default: `var(--ki-text-high-em)`.
- `--ki-card-filled-bg`: Tinted card background. Default: `var(--ki-surface-s2)`.
- `--ki-card-filled-fg`: Text on the filled card background. Default: `var(--ki-text-high-em)`.
- `--ki-card-footer-padding`: dimension used by the card component for footer padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-gap`: 12px gap between card regions. Material 3 uses zero. Default: onmars `var(--ki-space-xl)`, material3 `var(--ki-space-zero)`.
- `--ki-card-header-padding`: dimension used by the card component for header padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-media-padding`: 8px inline inset for card media. Material 3 places media flush with the card edge. Default: onmars `var(--ki-space-md)`, material3 `var(--ki-space-zero)`.
- `--ki-card-media-radius`: 20px radius for the corners of slotted media. Default: `var(--ki-radius-big-component-sm)`.
- `--ki-card-outlined-bg`: Page-coloured background for an outlined card. Default: `var(--ki-surface-s0)`.
- `--ki-card-outlined-border`: Boundary colour for an outlined card. Default: `var(--ki-outline-low-em)`.
- `--ki-card-outlined-border-width`: Hairline width for an outlined card. Default: `var(--ki-size-border-hairline)`.
- `--ki-card-outlined-fg`: Text on the outlined card background. Default: `var(--ki-text-high-em)`.
- `--ki-card-padding-block`: dimension used by the card component for the surface block padding (16px carried by the card surface itself so stacked region paddings no longer double to 32px; formalizes the fallback ki-card.css already consumes). Default: `var(--ki-space-3xl)`.
- `--ki-card-passive-hover-shadow`: Shadow of a passive card when hovered. Default: onmars `var(--ki-card-elevation)`, material3 `var(--ki-elevation-e2)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-card-title-family`: Family used for a clickable card title. Default: `var(--ki-typography-family-heading)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-elevation-e2`: Elevation e2 shadow for raised controls and cards. Default: onmars `0 1px 2px 0 light-dark(rgba(24,22,19,0.05),rgba(0,0,0,0.4)),0 4px 10px 0 light-dark(rgba(24,22,19,0.06),transparent),0 3px 8px 0 light-dark(transparent,rgba(0,0,0,0.35))`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 2px 6px 2px rgba(0,0,0,0.15)`.
- `--ki-elevation-none`: Flat surfaces carry no resting shadow. Default: `0 0 #0000`.
- `--ki-focus-action-shadow`: Glow added to the focus ring of an onmars action. Default: onmars `var(--ki-focus-primary)`, material3 `var(--ki-elevation-none)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-motion-distance-sm`: Motion travel distance sm (4px): small slide/settle offsets. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-duration-medium-1`: Medium motion duration 1. Material 3 uses 250ms and Onmars uses 240ms. Default: onmars `var(--ki-duration-moderate)`, material3 `250ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-transform-action-feedback`: Pressed transform for an onmars standalone action. Default: onmars `var(--ki-transform-action-press)`, material3 `var(--ki-transform-none)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-title-1`: semantic dimension for typography line height title 1. Default: `var(--ki-font-line-height-title-1)`.
- `--ki-typography-size-title-1`: semantic dimension for typography size title 1. Default: `var(--ki-font-size-title-1)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | hover | `--ki-card-hover-overlay` | `var(--ki-surface-hover-overlay)` | Pointer hover state layer on a primary-action card. |
| default | — | hover | `--ki-card-hover-shadow` | onmars `var(--ki-card-elevation)`, material3 `var(--ki-elevation-e2)` | Hover shadow of a primary-action card. |
| elevated | — | hover | `--ki-card-elevated-hover-shadow` | onmars `var(--ki-card-elevated-shadow)`, material3 `var(--ki-card-hover-shadow)` | Hover shadow of a raised primary-action card. |
