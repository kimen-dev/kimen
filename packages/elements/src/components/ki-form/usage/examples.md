# Using ki-form

Use named native or Kimen fields in the default slot. Use fieldsets with legends
to group related controls. Set `field-grid` to arrange direct fields in columns.
Built-in Submit validates the fields and emits a submission on click or Enter
from a single-line field. Reset restores native field defaults. To supply your
own native submit or reset controls, place them in the `actions` slot.

An invalid submission announces a summary and focuses the first invalid field.
A valid `ki-submit` supplies `event.detail.formData`, including repeated field
names and files. In a guarded spec, bind an action to the form and use
`collect` to name which field nodes supply action data.

For schema mode, set the `schema` property to an object schema with scalar
fields and optional defaults. Set `value` to supply initial answers. Accepting
the form also emits `ki-respond` with typed answers in `content`. Decline and
Cancel return their respective actions without content.

```html
<ki-form heading="Contact details" message="Tell us where to send the receipt." field-grid>
  <ki-input label="Name" name="name" value="Alex" required></ki-input>
  <ki-input label="Email" name="email" type="email" required></ki-input>
</ki-form>
```
