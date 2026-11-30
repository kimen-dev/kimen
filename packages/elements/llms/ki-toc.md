# ki-toc

> Builds section navigation and follows the current section as the reader scrolls.

## When to use

help readers jump through a report, guide or long article.

## When not to use

navigate between pages or between the steps of a task.

## Examples

# Using ki-toc

Point `for` at a region in the same document or shadow root. The default `levels` are 2–3. Supply stable heading IDs for shareable links. The active link follows scrolling, and selecting a link moves focus to the heading. Place authored links in the default slot to provide navigation before registration.

```html
<ki-toc for="deploy-guide">
  <nav aria-label="On this page">
    <a href="#prepare-release">Prepare</a>
    <a href="#verify-release">Verify</a>
  </nav>
</ki-toc>
<article id="deploy-guide" tabindex="0" style="block-size:10rem;overflow:auto" aria-label="Release guide">
  <h2 id="prepare-release">Prepare</h2>
  <p>Review the checks and select the release.</p>
  <h3 id="verify-environment">Check the environment</h3>
  <p>Confirm the services and the active configuration.</p>
  <h2 id="verify-release">Verify</h2>
  <p>Check that the deployment reports healthy.</p>
</article>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-toc`: the default, only the tokens ki-toc needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `for` (string, default ''): ID of the content region in the same document or shadow root.
- `label` (string, default 'On this page'): Visible caption and accessible name of the navigation.
- `levels` (string, default '2-3'): A heading level or an inclusive range, such as 2-3.

## Slots

- (default): Optional authored navigation for script-free pages or missing targets.

## Parts

- `caption`: The visible name of the navigation.
- `link`: A section link.
- `list`: The list of section links.
- `navigation`: The generated navigation landmark.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-divider-thickness`: 1px thickness of the divider rule. Default: `var(--ki-size-border-hairline)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-control`: Outline for empty controls such as fields, checkboxes, radios and switches. Keep at least 3:1 against supported surfaces (s0–s2). Default: onmars `light-dark(#86827b,#7f7c77)`, material3 `light-dark(#79747e,#938f99)`.
- `--ki-outline-low-em`: semantic color for outline low em. Default: onmars `light-dark(rgba(24,22,19,0.1),rgba(255,250,240,0.1))`, material3 `light-dark(#e7e0ec,#36343b)`.
- `--ki-sidebar-font-family`: Typeface of sidebar controls and copy. Default: `var(--ki-typography-family-body)`.
- `--ki-sidebar-font-size`: Font size of navigation labels. Default: `var(--ki-typography-size-body-1)`.
- `--ki-sidebar-item-padding`: Inline inset of an expanded row. Default: `var(--ki-space-md)`.
- `--ki-sidebar-item-weight`: Weight of the navigation label. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-sidebar-line-height`: Line height of navigation labels. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-surface-pressed-overlay-inverse`: Pressed overlay for light-toned fills such as secondary buttons. It strengthens the hover overlay from 3% to 5% in either scheme. Default: onmars `light-dark(var(--ki-color-black-5),var(--ki-color-white-5))`, material3 `var(--ki-color-black-5)`.
- `--ki-toc-caption-fg`: Landmark caption ink. Default: `var(--ki-sidebar-group-fg)`.
- `--ki-toc-current-bg`: Current section tint. Default: onmars `var(--ki-sidebar-item-current-bg)`, material3 `var(--ki-surface-transparent)`.
- `--ki-toc-current-fg`: Current section ink and marker. Default: onmars `var(--ki-sidebar-item-current-fg)`, material3 `var(--ki-link-fg)`.
- `--ki-toc-current-width`: Current section marker width. Default: `var(--ki-focus-ring-width)`.
- `--ki-toc-link-fg`: Resting entry ink. Default: `var(--ki-sidebar-item-fg)`.
- `--ki-toc-link-hover-fg`: Hovered entry ink. Default: `var(--ki-sidebar-item-hover-fg)`.
- `--ki-toc-link-radius`: Entry corner. Default: onmars `var(--ki-sidebar-item-radius)`, material3 `var(--ki-badge-xs-radius)`.
- `--ki-toc-section-indent`: Indent per nested level. Default: `var(--ki-sidebar-item-padding)`.
- `--ki-typography-letter-spacing-spaced-out`: Expanded letter spacing for overlines (0.02em). Default: `var(--ki-font-letter-spacing-spaced-out)`.
- `--ki-typography-line-height-caption-1`: semantic dimension for typography line height caption 1. Default: `var(--ki-font-line-height-caption-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
