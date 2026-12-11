# ki-kbd

> Displays the keys in a keyboard shortcut using native keyboard-input markup.

## When to use

name shortcuts in instructions, menus or tooltips.

## When not to use

display source code or offer a clickable control.

## Examples

# Using ki-kbd

Use plus signs to separate keys and a trailing double plus for the plus key. Use `Mod+K` for a shortcut that follows the platform. Localize the spoken names with the modifier and key label props. Outside Apple platforms the visible abbreviations follow the page language, and the `control-key-label`, `shift-key-label`, `alt-key-label` and `escape-key-label` props set them directly.

```html
<p>On macOS, press <ki-kbd keys="Command+K"></ki-kbd> to search.</p>
```

## One keycap for a whole combination

Add `combined` to draw the keys of a combination inside a single keycap. Its
accessible name is still the sequence of spoken key names.

```html
<p>Press <ki-kbd combined keys="Option+Space"></ki-kbd> to open the launcher.</p>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-kbd`: the default, only the tokens ki-kbd needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `alt-key-label` (string | undefined, default 'Alt'): Visible abbreviation for the Alt key outside Apple platforms.
- `alt-label` (string, default 'Alt'): Spoken name for the Alt key.
- `combined` (boolean | undefined, default false): Draw the whole combination in one keycap. Its accessible name stays the sequence of spoken key names.
- `command-label` (string, default 'Command'): Spoken name for the Command glyph.
- `control-key-label` (string | undefined, default 'Ctrl'): Visible abbreviation for the Control key outside Apple platforms.
- `control-label` (string, default 'Control'): Spoken name for the Control key.
- `enter-label` (string, default 'Enter'): Spoken name for the Return glyph.
- `escape-key-label` (string | undefined, default 'Esc'): Visible abbreviation for the Escape key.
- `escape-label` (string, default 'Escape'): Spoken name for the Escape key.
- `keys` (string, required, default ''): A key or plus-separated chord. Mod resolves to Command on Apple platforms and Control elsewhere. Use Ctrl++ for Control and the plus key.
- `meta-label` (string, default 'Meta'): Spoken name for the Meta key on non-Apple platforms.
- `option-label` (string, default 'Option'): Spoken name for the Option glyph.
- `shift-key-label` (string | undefined, default 'Shift'): Visible abbreviation for the Shift key outside Apple platforms.
- `shift-label` (string, default 'Shift'): Spoken name for the Shift key.
- `size` ("md" | "sm", default 'md'): Use sm in menus and tooltips or md in running text.

## JavaScript properties

None.

## Slots

None.

## Parts

- `key`: Each individual keycap, or the single keycap when combined.
- `shortcut`: The full shortcut.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-badge-font-family`: font family used by the badge component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-kbd-cap-bg`: Keycap surface. Default: onmars `var(--ki-surface-raised)`, material3 `var(--ki-surface-s0)`.
- `--ki-kbd-cap-border`: Keycap outline. Default: `var(--ki-outline-control)`.
- `--ki-kbd-cap-fg`: Keycap ink. Default: `var(--ki-text-supporting)`.
- `--ki-kbd-cap-min-size`: Medium keycap minimum size. Default: `var(--ki-layout-spacing-6xl)`.
- `--ki-kbd-cap-radius`: Keycap corner. Default: `var(--ki-badge-xs-radius)`.
- `--ki-kbd-cap-sm-min-size`: Small keycap minimum size. Default: `var(--ki-layout-spacing-4xl)`.
- `--ki-layout-spacing-sm`: The sm spacing step for a stack or grid gap. Default: `var(--ki-space-sm)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
