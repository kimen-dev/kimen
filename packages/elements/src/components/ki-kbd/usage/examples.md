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
