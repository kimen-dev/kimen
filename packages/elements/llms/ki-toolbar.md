# ki-toolbar

> Groups frequent page actions in a floating, docked, or inline toolbar.

## When to use

group a small set of related page actions, such as text
formatting or the commands on a compact message screen.

## When not to use

for site navigation, mutually exclusive choices, or a docked
bar on a screen already using MobileNav.

## Examples

# Toolbar examples

Use `variant="quaternary"` for toolbar commands. Reserve `variant="ghost"`
for actions presented as links.

## Floating formatting controls

```html
<ki-toolbar label="Formatting">
  <ki-button variant="quaternary" size="sm">Bold</ki-button>
  <ki-divider orientation="vertical"></ki-divider>
  <ki-button variant="quaternary" size="sm">Insert link</ki-button>
</ki-toolbar>
```

Give icon-only actions their own label. With ToggleIconButton available, a
`ki-icon-button` with `toggle`, `selected` and `label="Bold"` owns the
pressed state and activation of the Bold command.

## Inline view options

```html
<ki-toolbar variant="inline" label="View options">
  <ki-button variant="quaternary" size="sm">Zoom in</ki-button>
  <ki-button variant="quaternary" size="sm">Zoom out</ki-button>
</ki-toolbar>
```

Place the toolbar next to the content it controls. The inline surface sits
in the page flow without a shadow.

## Docked message actions

```html
<ki-toolbar label="Message actions" variant="docked" tone="vibrant" hide-on-scroll>
  <ki-button variant="quaternary" size="sm">Archive</ki-button>
  <ki-button variant="quaternary" size="sm">Mark unread</ki-button>
</ki-toolbar>
```

Reserve the bottom edge for the toolbar and leave space for its minimum
height plus `env(safe-area-inset-bottom, 0px)` below page content. Use this
variant on compact pages without MobileNav.

## Floating with a FAB

When `ki-fab` is available, register it alongside the toolbar and buttons
when using direct imports. Give the FAB a label and use its named slot.

```html
<ki-toolbar label="Message actions" tone="vibrant">
  <ki-button variant="quaternary" size="sm">Archive</ki-button>
  <ki-fab slot="fab" label="Reply"></ki-fab>
</ki-toolbar>
```

This companion action follows the toolbar in the Tab sequence. Handle actions
on the slotted controls. The toolbar coordinates navigation and placement.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-toolbar`: the default, only the tokens ki-toolbar needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `hide-on-scroll` (boolean, default false): Hides on downward page scroll and reveals on upward scroll or when an action receives focus. Use for secondary actions where content needs room.
- `label` (string, required): Accessible name for the group, such as "Formatting". Supply it in the page's language.
- `orientation` ("horizontal" | "vertical", default 'horizontal'): Layout and keyboard axis. Floating and inline support vertical. Docked is always horizontal.
- `tone` ("standard" | "vibrant", default 'standard'): Surface palette. Use vibrant to emphasize the toolbar with an accent tint.
- `variant` ("docked" | "floating" | "inline", default 'floating'): Floating has elevation and leaves placement to the page. Inline sits in the page flow without elevation. Docked fixes the bar to the bottom edge.

## JavaScript properties

None.

## Slots

- (default): Direct ki-button, ki-icon-button (including toggles), native button and ki-divider children. Give every icon-only action an accessible name.
- `fab`: A companion ki-fab for the floating variant. It follows the toolbar and has its own Tab stop.

## Parts

- `toolbar`: The named surface containing the grouped actions.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-toolbar-backdrop-filter`: Complete backdrop filter behind the surface. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-toolbar-bg`: Background of the standard toolbar. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s2)`.
- `--ki-toolbar-bg-image`: Optional image above the solid surface color. Default: `var(--ki-surface-image-none)`.
- `--ki-toolbar-border`: Hairline edge color. Default: onmars `var(--ki-card-border-color)`, material3 `var(--ki-outline-none)`.
- `--ki-toolbar-docked-padding-inline`: Inline insets for docked actions. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-toolbar-docked-radius`: Corner radius of the docked toolbar. Default: `var(--ki-layout-spacing-zero)`.
- `--ki-toolbar-fab-gap`: Gap between a floating toolbar and its companion FAB. Default: `var(--ki-layout-spacing-md)`.
- `--ki-toolbar-fg`: Foreground of the standard toolbar. Default: `var(--ki-text-high-em)`.
- `--ki-toolbar-gap`: Gap between toolbar actions. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-layout-spacing-xs)`.
- `--ki-toolbar-height`: Minimum height derived from ki-button lg. Default: onmars `var(--ki-space-14xl)`, material3 `var(--ki-layout-spacing-18xl)`.
- `--ki-toolbar-padding`: Toolbar surface padding. Default: onmars `var(--ki-space-md)`, material3 `var(--ki-layout-spacing-md)`.
- `--ki-toolbar-radius`: Floating and inline corner radius. Default: onmars `var(--ki-radius-component-lg)`, material3 `var(--ki-radius-round)`.
- `--ki-toolbar-scroll-duration`: Duration of the scroll visibility transition. Default: `var(--ki-motion-duration-medium-1)`.
- `--ki-toolbar-scroll-easing`: Easing of the scroll visibility transition. Default: `var(--ki-motion-easing-standard)`.
- `--ki-toolbar-shadow`: Floating toolbar shadow. Default: `var(--ki-elevation-e3)`.
- `--ki-toolbar-undocked-min-height`: Floating and inline minimum height. Default: onmars `var(--ki-toolbar-height)`, material3 `var(--ki-space-zero)`.
- `--ki-toolbar-vibrant-bg`: Accent background of the vibrant toolbar. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-toolbar-vibrant-fg`: Foreground on the vibrant toolbar. Default: `var(--ki-text-primary-on-primary-light)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
