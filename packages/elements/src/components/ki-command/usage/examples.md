# Using ki-command

Place this element directly in `ki-command-palette` and provide a stable `value`. Its default slot is the command label. An optional `group` names a results group. Use `icon-name` for a registered glyph. The optional `shortcut` is shown beside the label. The application owns the command and its shortcut behavior.

```html
<ki-command-palette open>
  <ki-command value="settings" group="Go to" icon-name="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>
```
