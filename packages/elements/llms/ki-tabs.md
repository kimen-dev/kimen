# ki-tabs

> A tab group for switching between peer content views.

## When to use

switch between small sets of peer views inside the same page,
with one visible panel at a time. Use primary for the screen-level group
and secondary inside content.

## When not to use

selecting form values
(use `ki-radio-group`), page navigation (use links), step flows, or
standalone `ki-tab` / `ki-tab-panel` children outside this group.

## Examples

Tabs pair with panels through a shared `value`; the group's `value` selects the active pair and `label` names the tablist:

```html
<ki-tabs label="Settings" value="email">
  <ki-tab value="email">Email</ki-tab>
  <ki-tab value="security">Security</ki-tab>
  <ki-tab-panel value="email">Email delivery preferences</ki-tab-panel>
  <ki-tab-panel value="security">Security and sign-in preferences</ki-tab-panel>
</ki-tabs>
```

A disabled tab stays visible but cannot be selected by any modality; user selection dispatches a composed `ki-change` event carrying the new value in `detail.value` (programmatic `value` writes stay silent):

```html
<ki-tabs label="Billing" value="plans">
  <ki-tab value="plans">Plans</ki-tab>
  <ki-tab value="invoices" disabled>Invoices</ki-tab>
  <ki-tab-panel value="plans">Plan management</ki-tab-panel>
  <ki-tab-panel value="invoices">Invoice history</ki-tab-panel>
</ki-tabs>
```

Use a primary group for tabs at screen level. In content, use
`variant="secondary"` for a full-width selection indicator. A decorative
SVG in a tab's `icon` slot stacks above the label in primary tabs and
appears before the label in secondary tabs. Set `icon-layout="inline"` or
`icon-layout="stacked"` to override the layout for the group.

```html
<ki-tabs label="Mail sections" variant="secondary">
  <ki-tab value="inbox">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M3 5h18v14H3zM3 5l9 7 9-7" />
    </svg>
    Inbox
  </ki-tab>
  <ki-tab-panel value="inbox">Incoming messages</ki-tab-panel>
</ki-tabs>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-tabs`: the default, only the tokens ki-tabs needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `icon-layout` ("inline" | "stacked" | undefined): Positions the decorative icon relative to its tab label. When omitted, primary stacks the icon above the label and secondary puts it inline.
- `label` (string | undefined): Accessible name for the tablist. Always provide one when multiple tab groups may appear in a view. When NOT to use: do not use `label` as a visible heading; render visible context in surrounding content.
- `size` ("lg" | "md" | "sm" | "xl" | "xs", default 'md'): Token-backed strip size: every `ki-tab` it holds is 24, 32, 40, 48 or 56px tall in onmars, with its text, and the gap between tabs follows. The strip decides for all its tabs; a tab has no size of its own. An unrecognized value matches no style rule and keeps the medium metrics. When to use: match the size of the controls around the strip. When NOT to use: do not pick a smaller size to fit a dense region or a larger one for touch; declare `data-ki-density` on the region instead, which composes with every size.
- `value` (string, default ''): Resolved selected value. The attribute declares the initial request; the live property falls back to the first enabled owner tab, or `""` when no tab is selectable. Programmatic writes are silent.
- `variant` ("primary" | "secondary" | undefined, default 'primary'): Visual treatment for the group. Use one primary group per screen and secondary groups within content.

## Slots

- (default): `ki-tab` and `ki-tab-panel` children. Tabs are auto-assigned to an internal named slot as managed output.

## Parts

- `tablist`: Internal row around the tab strip: gap, alignment and the divider. The strip inside it carries the `tablist` role.

## Events

- `ki-change` (CustomEvent<{ value: string }>): Fired once after a user-driven selection change from pointer or keyboard navigation. `detail.value` is the resolved selected value and `value` is already current when listeners run. Programmatic `value` writes and first-render fallback are silent.

## Methods

None.

## Other CSS custom properties

- `--ki-motion-distance-xs`: Motion travel distance xs (2px): hover-lift offsets. Default: `var(--ki-space-xxs)`.
- `--ki-tab-icon-stacked-gap`: Gap from a stacked tab icon to its label. Default: `var(--ki-layout-spacing-xxs)`.
- `--ki-tab-icon-stacked-min-block-size`: Minimum block size for a tab with a stacked icon. Default: `var(--ki-layout-spacing-18xl)`.
- `--ki-tab-lg-font-size`: dimension used by the tab component for lg font size (Tab-nav-item 10048:1068 lg: UI/body-2). Default: onmars `var(--ki-typography-size-body-2)`, material3 `var(--ki-typography-size-body-1)`.
- `--ki-tab-lg-line-height`: dimension used by the tab component for lg line height (Tab-nav-item 10048:1068 lg: UI/body-2). Default: onmars `var(--ki-typography-line-height-body-2)`, material3 `var(--ki-typography-line-height-body-1)`.
- `--ki-tab-lg-min-block-size`: dimension used by the tab component for lg min block size (Tab-nav-item 10048:1068 lg: 48px). Default: onmars `var(--ki-space-14xl)`, material3 `var(--ki-space-7xl)`.
- `--ki-tab-padding-block-end`: dimension used by the tab component for padding block end (MarsUI Tab_nav_item: 8px inset keeping the 2px underline clear of the 13/24 label; formalizes the fallback ki-tab.css already consumes). Default: `var(--ki-space-md)`.
- `--ki-tab-primary-indicator-height`: Height of the content-width indicator on a primary icon tab. Default: `var(--ki-control-indicator-width-medium)`.
- `--ki-tab-secondary-indicator-height`: Height of the full-width indicator on a secondary tab. Default: `var(--ki-control-indicator-width-thin)`.
- `--ki-tab-sm-font-size`: dimension used by the tab component for sm font size (Tab-nav-item 10048:1068 sm: UI/para). Default: `var(--ki-typography-size-body-1)`.
- `--ki-tab-sm-line-height`: dimension used by the tab component for sm line height (Tab-nav-item 10048:1068 sm: UI/para). Default: onmars `var(--ki-typography-line-height-para)`, material3 `var(--ki-typography-line-height-body-1)`.
- `--ki-tab-sm-min-block-size`: dimension used by the tab component for sm min block size (Tab-nav-item 10048:1068 sm: 32px). Default: onmars `var(--ki-space-10xl)`, material3 `var(--ki-space-7xl)`.
- `--ki-tab-xl-font-size`: dimension used by the tab component for xl font size (Tab-nav-item 10048:1068 xl: UI/title-2). Default: onmars `var(--ki-typography-size-title-2)`, material3 `var(--ki-typography-size-body-1)`.
- `--ki-tab-xl-line-height`: dimension used by the tab component for xl line height (Tab-nav-item 10048:1068 xl: UI/title-2). Default: onmars `var(--ki-typography-line-height-title-2)`, material3 `var(--ki-typography-line-height-body-1)`.
- `--ki-tab-xl-min-block-size`: dimension used by the tab component for xl min block size (Tab-nav-item 10048:1068 xl: 56px). Default: onmars `var(--ki-space-16xl)`, material3 `var(--ki-space-7xl)`.
- `--ki-tab-xs-font-size`: dimension used by the tab component for xs font size (Tab-nav-item 10048:1068 xs: UI/caption-2). Figma draws caption_1, 10px; caption_2, 12px, is the smallest text the library ships (spec 050 D7). Default: onmars `var(--ki-typography-size-caption-2)`, material3 `var(--ki-typography-size-body-1)`.
- `--ki-tab-xs-line-height`: dimension used by the tab component for xs line height (Tab-nav-item 10048:1068 xs: UI/caption-2). Default: onmars `var(--ki-typography-line-height-caption-2)`, material3 `var(--ki-typography-line-height-body-1)`.
- `--ki-tab-xs-min-block-size`: dimension used by the tab component for xs min block size (Tab-nav-item 10048:1068 xs: 24px). Default: `var(--ki-space-7xl)`.
- `--ki-tabs-divider-color`: color used by the tabs component for divider color. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-med-em)`.
- `--ki-tabs-divider-width`: dimension used by the tabs component for the tablist divider width (the Tab_nav bar has no stroke; the hook stays for consumers to opt back in — material3 keeps its hairline via its override). Default: onmars `var(--ki-space-zero)`, material3 `var(--ki-size-border-hairline)`.
- `--ki-tabs-gap`: dimension used by the tabs component for gap (MarsUI md bar item gap Space/8xl 26px; the gap carries all spacing now that items have zero inline padding). Default: onmars `var(--ki-space-8xl)`, material3 `var(--ki-space-zero)`.
- `--ki-tabs-lg-gap`: dimension used by the tabs component for the lg gap between tabs (Tab-nav 10048:1249 lg binds Space/9xl, 28px). Default: onmars `var(--ki-space-9xl)`, material3 `var(--ki-space-zero)`.
- `--ki-tabs-sm-gap`: dimension used by the tabs component for the sm gap between tabs (Tab-nav 10048:1249 sm binds Space/7xl, 24px). Default: onmars `var(--ki-space-7xl)`, material3 `var(--ki-space-zero)`.
- `--ki-tabs-xl-gap`: dimension used by the tabs component for the xl gap between tabs (Tab-nav 10048:1249 xl binds Space/10xl, 32px). Default: onmars `var(--ki-space-10xl)`, material3 `var(--ki-space-zero)`.
- `--ki-tabs-xs-gap`: dimension used by the tabs component for the xs gap between tabs (Tab-nav 10048:1249 xs binds Space/5xl, 20px). Default: onmars `var(--ki-space-5xl)`, material3 `var(--ki-space-zero)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| secondary | — | selected-rest | `--ki-tabs-secondary-selected-rest-bg` | onmars `var(--ki-transparent-inverse)`, material3 `var(--ki-surface-s0)` | Selected secondary tab background at rest. |
| secondary | — | selected-rest | `--ki-tabs-secondary-selected-rest-fg` | `var(--ki-text-high-em)` | Selected secondary tab label foreground at rest. |
| secondary | — | unselected-rest | `--ki-tabs-secondary-unselected-rest-bg` | onmars `var(--ki-transparent-inverse)`, material3 `var(--ki-surface-s0)` | Secondary tab background at rest. |
| secondary | — | unselected-rest | `--ki-tabs-secondary-unselected-rest-fg` | `var(--ki-text-supporting)` | Secondary tab label foreground at rest. |
