# Step examples

Place each step directly inside a `ki-stepper`. Use plain text or passive
inline markup for the label and `description` for supporting text.

```html
<ki-stepper label="Checkout progress" orientation="vertical">
  <ki-step state="done" href="/checkout/address">Address</ki-step>
  <ki-step state="current" description="Confirm the billing address.">Billing</ki-step>
  <ki-step>Review</ki-step>
</ki-stepper>
```

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Use a direct anchor in the default slot. The anchor’s destination takes precedence over the step’s `href`. Its own `aria-current` is preserved, and `state` still controls the progress marker and current-step summary. The completed step’s `href` attribute form links after registration. Open the disclosure in a compact stepper to reach the link after registration.

Put state text inside the anchor so its accessible name includes the state. The completed link below is announced as “Account, Completed”. Keep native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-stepper label="Workspace setup" orientation="vertical">
  <ki-step state="done">
    <a href="/setup/account">Account<span class="visually-hidden">, Completed</span></a>
  </ki-step>
  <ki-step state="current">Review</ki-step>
</ki-stepper>
```

Use your page’s visually hidden utility or add this CSS.

```css
.visually-hidden {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
```
