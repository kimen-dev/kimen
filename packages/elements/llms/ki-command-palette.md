# ki-command-palette

> A modal keyboard entry point to application commands.

## When to use

Search and run actions or jump to destinations from one place.

## When not to use

Search content or list actions for one object.

## Examples

# Using ki-command-palette

Set `open` from an application button or shortcut. Use the `commands` JavaScript property or direct `ki-command` children with unique values. Listen for `ki-command` and route its `detail.id` to an application action.

The search matches characters in order, even when letters are omitted. Up and Down move the active result, Enter runs it, and Escape returns focus to the invoker. Recent commands appear when the query is empty. Call `setGlobalShortcut()` in JavaScript to opt into the document shortcut. Editable controls keep their shortcuts by default. Trusted apps can call `setGlobalShortcut(true, { inEditable: true })` to reserve the chord there. The command handler runs after the modal closes and focus returns. The default `shortcut` is `Mod+K`, which uses Command on Apple platforms and Control elsewhere. Change it with a modifier chord such as `Ctrl+Shift+K`.

```html
<ki-command-palette open>
  <ki-command value="deploy" group="Actions" icon-name="rocket" shortcut="Mod+D">Deploy Billing API</ki-command>
  <ki-command value="ask" group="Actions" shortcut="Mod+J">Ask the agent</ki-command>
  <ki-command value="overview" group="Go to" icon-name="layout-dashboard">Overview</ki-command>
  <ki-command value="settings" group="Go to" icon-name="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-command-palette`: the default, only the tokens ki-command-palette needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `close-label` (string, default 'Close'): Close action and legend label. The button name also includes the Escape keycap.
- `empty-label` (string, default 'No commands match.'): Status message shown when no commands match.
- `escape-label` (string, default 'Esc'): Keycap label for the Escape key.
- `heading` (string, default 'Command palette'): Accessible name of the modal.
- `move-label` (string, default 'Move'): Visible label in the keyboard legend for movement.
- `open` (boolean, default false): Opens the native modal and focuses the search field.
- `placeholder` (string, default 'Type a command or search…'): Query field placeholder.
- `recent-label` (string, default 'Recent'): Heading above recently used commands.
- `results-label` (string, default 'Commands'): Accessible name of the listbox.
- `run-label` (string, default 'Run'): Visible label in the keyboard legend for activation.
- `search-label` (string, default 'Command'): Accessible name of the command search field.
- `shortcut` (string, default 'Mod+K'): Modifier chord used when the document shortcut is enabled, such as Ctrl+Shift+K.
- `value` (string, default ''): Last command identifier. Writing it does not run a command.

## JavaScript properties

- `commands` (readonly KiCommandEntry[]): Commands as application data. When omitted, direct ki-command children supply the list.

## Slots

- (default): ki-command declarations when the commands property is omitted.

## Parts

- `dialog`: Modal surface.
- `empty`: Message shown when there are no matching commands.
- `footer`: Keyboard legend.
- `group-label`: Visible group name.
- `input`: Combobox field.
- `key`: Keyboard hint.
- `listbox`: Scrollable results.
- `option`: Command row.
- `search`: Search row.

## Events

- `ki-command` (CustomEvent<KiCommandDetail>): Reports the selected command after the native modal closes and focus returns.

## Methods

- `setGlobalShortcut(enabled, options)` (Promise<void>): Enables or disables the document shortcut for trusted application code. Set `inEditable` to reserve the chord inside inputs and editable surfaces.

## CSS custom properties

- `--ki-badge-font-family`: font family used by the badge component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-command-palette-key-bg`: Fill of the keyboard legend and Escape keycap. Default: `var(--ki-kbd-cap-bg)`.
- `--ki-command-palette-key-fg`: Ink of the keyboard legend and Escape keycap. Default: `var(--ki-kbd-cap-fg)`.
- `--ki-command-palette-option-selected-bg`: Active result fill. Default: `var(--ki-list-item-selected-bg)`.
- `--ki-command-palette-option-selected-fg`: Active result text. Default: `var(--ki-list-item-selected-fg)`.
- `--ki-command-palette-panel-bg`: Modal surface. Default: `var(--ki-surface-raised)`.
- `--ki-command-palette-panel-fg`: Modal text. Default: `var(--ki-text-high-em)`.
- `--ki-command-palette-panel-width`: Modal width. Default: `var(--ki-size-surface-md)`.
- `--ki-command-palette-results-max-size`: Results height limit. Default: `var(--ki-size-surface-xs)`.
- `--ki-command-palette-search-height`: Search row height. Default: `var(--ki-button-xl-height)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-dialog-radius`: Dialog corner radius (20px). Increase it for larger dialogs. Default: onmars `var(--ki-radius-component-3xl)`, material3 `var(--ki-radius-big-component-lg)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-input-font-size`: dimension used by the input component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-input-font-size-touch`: dimension used by the input component for the text a person types under a coarse primary pointer: 16px, under which Safari on iOS zooms the page into the focused field. The onmars type scale has no 16px step. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-input-rest-bg`: Resting field fill. It separates the input area from the page. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-kbd-cap-border`: Keycap outline. Default: `var(--ki-outline-control)`.
- `--ki-kbd-cap-radius`: Keycap corner. Default: `var(--ki-badge-xs-radius)`.
- `--ki-kbd-cap-sm-min-size`: Small keycap minimum size. Default: `var(--ki-layout-spacing-4xl)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-5xl`: The 5xl spacing step for a stack or grid gap. Default: `var(--ki-space-5xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-menu-border`: Popup edge and the filter divider. Default: `var(--ki-outline-low-em)`.
- `--ki-menu-border-width`: Thickness of menu border and dividers. Default: `var(--ki-menu-layout-edge-width)`.
- `--ki-menu-item-height`: Default action row minimum height. Default: `var(--ki-menu-layout-row-min)`.
- `--ki-menu-item-hover-bg`: Background behind hovered or keyboard-focused actions. Default: `var(--ki-surface-s3)`.
- `--ki-menu-item-radius`: Action row corner radius. Default: `var(--ki-menu-layout-row-radius)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-letter-spacing-spaced-out`: Expanded letter spacing for overlines (0.02em). Default: `var(--ki-font-letter-spacing-spaced-out)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-overline`: semantic dimension for typography size overline. Default: `var(--ki-font-size-overline)`.
- `--ki-typography-weight-body-bold`: semantic font weight for typography weight body bold. Default: `var(--ki-font-weight-body-bold)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
