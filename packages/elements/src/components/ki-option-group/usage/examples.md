A group names a section of a `ki-select` list. Its `label` is the visible heading and the accessible name of the group; the options keep their own values:

```html
<ki-select label="Chapter" name="chapter" placeholder="Choose a chapter">
  <ki-option-group label="Part one">
    <ki-option value="intro">Introduction</ki-option>
    <ki-option value="scope">Scope</ki-option>
  </ki-option-group>
  <ki-option-group label="Part two">
    <ki-option value="method">Method</ki-option>
  </ki-option-group>
</ki-select>
```

An option takes an `end` slot for a status word or badge, a `ki-divider` between options draws a rule, and a `footer` slot on the select adds a note below the list. The end content is read as the option's description, never as part of its name:

```html
<ki-select label="Model" name="model" placeholder="Choose a model">
  <ki-option value="a">Model A<span slot="end">connected</span></ki-option>
  <ki-option value="b">Model B<span slot="end">draft</span></ki-option>
  <ki-divider></ki-divider>
  <ki-option value="c">Model C</ki-option>
  <span slot="footer">Draft models are not billed.</span>
</ki-select>
```

Do not use a group in `ki-combobox`, which keeps a flat list, and do not nest groups.
