# ki-command

> An authored command for a command palette.

## When to use

Declare commands as children of ki-command-palette in HTML or a guarded spec.

## When not to use

Standalone actions or navigation links.

## Examples

# Using ki-command

Place this element directly in `ki-command-palette` and provide a stable `value`. Its default slot is the command label. An optional `group` names a results group. Use `icon-name` for a registered glyph. The optional `shortcut` is shown beside the label. The application owns the command and its shortcut behavior.

```html
<ki-command-palette open>
  <ki-command value="settings" group="Go to" icon-name="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-command`: the default, only the tokens ki-command needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `group` (string, default ''): Optional group name.
- `icon-name` (string, default ''): Optional registered icon name.
- `shortcut` (string, default ''): Display-only shortcut, such as Mod+K.
- `value` (string, required, default ''): Stable identifier reported when this command runs.

## JavaScript properties

None.

## Slots

- (default): Plain text command name.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
