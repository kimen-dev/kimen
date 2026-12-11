Options are declared as `ki-option` children; the option text is the visible label and `value` is the submitted value:

```html
<ki-select label="Country" name="country" placeholder="Choose a country">
  <ki-option value="es">Spain</ki-option>
  <ki-option value="fr">France</ki-option>
  <ki-option value="pt">Portugal</ki-option>
</ki-select>
```

An option without `value` submits its trimmed label text, and `required` blocks submission while empty:

```html
<form>
  <ki-select label="Team size" name="size" required>
    <ki-option>1-10</ki-option>
    <ki-option>11-50</ki-option>
    <ki-option disabled>51+</ki-option>
  </ki-select>
  <ki-button variant="primary">Continue</ki-button>
</form>
```

## An error from the application

Set `custom-error` to show the application's verdict on the submitted
choice, such as a server-side check. The select is invalid, blocks its form
and is announced as invalid at once. Choosing another option withdraws the
error. Remove the attribute when a new attempt starts: setting the same text
again while it is still set shows nothing.

```html
<ki-select label="Country" name="country" value="ch" custom-error="We do not ship to Switzerland yet.">
  <ki-option value="es">Spain</ki-option>
  <ki-option value="ch">Switzerland</ki-option>
</ki-select>
```

## Hide the label in a toolbar

Use `label-hidden` when the layout already identifies the field, such as one
control in a filter row. The label leaves the screen but stays the accessible
name; help and error text stay visible. Keep the required `label`.

```html
<ki-select label="Type" label-hidden placeholder="All types" help-text="Filters the list below">
  <ki-option value="all">All types</ki-option>
  <ki-option value="invoice">Invoice</ki-option>
</ki-select>
```

## Group, label and annotate the options

Put related options under a `ki-option-group` heading. A heading is announced as the name of its group and is never highlighted or chosen; the arrow keys and typeahead skip it. Add a `ki-divider` between options or groups, an `end` slot on an option for a status word, and a `footer` slot for a note below the list:

```html
<ki-select label="Model" name="model" placeholder="Choose a model">
  <ki-option-group label="Connected">
    <ki-option value="a">Model A<span slot="end">ready</span></ki-option>
  </ki-option-group>
  <ki-divider></ki-divider>
  <ki-option-group label="Drafts">
    <ki-option value="b">Model B<span slot="end">draft</span></ki-option>
  </ki-option-group>
  <span slot="footer">Draft models are not billed.</span>
</ki-select>
```
