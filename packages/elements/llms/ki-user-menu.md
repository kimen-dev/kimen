# ki-user-menu

> An avatar-triggered menu for account actions and appearance preferences.

## When to use

Offer a signed-in identity, workspace, scheme choices, and account actions.

## When not to use

Object actions or a full settings page.

## Examples

# Using ki-user-menu

Set `name`, `email` and an optional `workspace`. Use `avatar-src` for an image and `avatar-initials` for its fallback. Signed-in identity is always in the header. Add `ki-menu-item` children for account actions. Sign out is supplied by the component.

Set `theme` to `light`, `dark` or `system` to offer those choices. Arrow keys, Home, End and typing move through actions, Enter selects, and Escape returns focus to the avatar. Read `detail.value` on `ki-select` to apply the selected scheme, switch workspace, run a custom action or sign out.

Supply additional actions as direct `ki-menu-item` children with no `type` or with `type="item"`.

```html
<ki-user-menu name="Mars" email="mars@example.com" workspace="Acme Studio" theme="system" open>
  <ki-menu-item value="profile"><ki-icon slot="start" name="user"></ki-icon>Profile</ki-menu-item>
  <ki-menu-item value="settings" shortcut="Mod+,"><ki-icon slot="start" name="settings"></ki-icon>Settings</ki-menu-item>
  <ki-menu-item value="help">Help and docs</ki-menu-item>
</ki-user-menu>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-user-menu`: the default, only the tokens ki-user-menu needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `avatar-initials` (string | undefined): Avatar initials. Defaults to the first two initials of the name.
- `avatar-src` (string | undefined, URL): Avatar image URL. Takes precedence over the convenience avatar property.
- `dark-label` (string, default 'Dark'): Accessible label of the dark scheme action.
- `email` (string, default ''): Account email displayed below the name.
- `light-label` (string, default 'Light'): Accessible label of the light scheme action.
- `menu-label` (string, default 'Account'): Accessible name of the popup.
- `name` (string, required, default ''): Account name displayed in the identity header.
- `open` (boolean, default false): Whether the anchored account menu is open.
- `sign-out-label` (string, default 'Sign out'): Visible label of the final account action.
- `system-label` (string, default 'System'): Accessible label of the system scheme action.
- `theme` ("dark" | "light" | "system" | undefined): Current appearance choice. Omit to hide the theme controls.
- `theme-label` (string, default 'Theme'): Visible and accessible label for the appearance choice group.
- `trigger-label` (string, default 'Account: {name}'): Accessible trigger label. The component replaces {name} and includes any avatar initials.
- `value` (string, default ''): Last selected action value. Writing it does not activate an action.
- `workspace` (string, default ''): Workspace name. Omit to hide the workspace switcher action.

## JavaScript properties

- `avatar` (string & {}, default ''): Image URL, relative image path, or initials for trusted application data.

## Slots

- (default): Direct plain ki-menu-item actions (type omitted or item) placed before Sign out.

## Parts

- `identity`: Name and email header.
- `menu`: Keyboard-operated menu.
- `panel`: Anchored account menu surface.
- `sign-out`: Final account action.
- `theme`: Labelled group of exclusive appearance choices.
- `trigger`: Avatar button.
- `workspace`: Workspace switcher action.

## Events

- `ki-select` (CustomEvent<KiUserMenuSelectDetail>): Reports the selected account action. The application performs it.

## Methods

None.

## CSS custom properties

- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-menu-border`: Popup edge and the filter divider. Default: `var(--ki-outline-low-em)`.
- `--ki-menu-border-width`: Thickness of menu border and dividers. Default: `var(--ki-menu-layout-edge-width)`.
- `--ki-menu-font-family`: Family for action labels and the filter. Default: `var(--ki-typography-family-body)`.
- `--ki-menu-font-size`: Text size for action labels and the filter. Default: `var(--ki-typography-size-body-1)`.
- `--ki-menu-item-hover-bg`: Background behind hovered or keyboard-focused actions. Default: `var(--ki-surface-s3)`.
- `--ki-menu-radius`: Popup corner radius. Default: `var(--ki-menu-layout-surface-radius)`.
- `--ki-menu-shadow`: Popup elevation shadow. Default: `var(--ki-elevation-e3)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-popover-gap`: Space between a floating surface and its trigger. Default: `var(--ki-anchored-surface-gap)`.
- `--ki-radio-selected-hover-bg`: Fill of a selected radio on hover. Keep the state distinct from rest in both schemes. Default: onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-radio-selected-rest-bg`: Resting fill of a selected radio. Uses brand color behind the contrasting dot. Default: onmars `var(--ki-surface-primary-med-em)`, material3 `var(--ki-surface-s0)`.
- `--ki-radio-selected-rest-fg`: Color of the 8px selected dot. Default: onmars `var(--ki-text-primary-on-primary)`, material3 `var(--ki-surface-primary-high-em)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-user-menu-panel-bg`: Account panel fill. Default: `var(--ki-menu-bg)`.
- `--ki-user-menu-panel-fg`: Account panel text. Default: `var(--ki-menu-fg)`.
- `--ki-user-menu-panel-width`: Account panel width. Default: `var(--ki-menu-max-inline-size)`.
