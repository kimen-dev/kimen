## Read a related page

For script-free HTML, author a native `<a href>` or put one in the default
slot of `ki-link`. Load `@kimen/tokens/css/base` for link styles before
registration. The `href` prop on `ki-link` creates a link only after registration.

```html
<p>Read the <ki-link><a href="/docs/catalog">catalog contract</a></ki-link> before adding a component.</p>
```

## Open an external resource

For a slotted link, put native attributes and all link content inside the
anchor, including any decorative icon, trailing content, and new-tab
announcement. The host's `href`, `target`, `rel`, `download`, `external`,
and `external-label` props and the `end` slot have no effect in this mode.

```html
<ki-link>
  <a href="https://github.com/kimen-dev/kimen" target="_blank" rel="noopener">Source on GitHub (opens in a new tab)</a>
</ki-link>
```

## Link from standalone navigation

```html
<nav aria-label="Resources">
  <ki-link href="/docs" underline="hover">Documentation</ki-link>
  <ki-link href="/changelog" variant="neutral" underline="hover">Changelog</ki-link>
</nav>
```

## Add a trailing icon

Register the `arrow-right` glyph with `@kimen/elements/icons/arrow-right` and
define `ki-icon`. The `end` slot spaces the icon using the link's icon gap
token. Keep the icon's default inherited size to use the link's icon size.

```html
<ki-link href="/docs/catalog" variant="neutral" style="--ki-link-font-weight: 500">
  Catalog contract<ki-icon slot="end" name="arrow-right"></ki-icon>
</ki-link>
```

## Navigate from a guarded surface

Supply `href` and the default text slot. The surface URL policy applies.
Leave the action binding unset for native navigation.

```json
{
  "version": 1,
  "root": {
    "component": "ki-link",
    "props": { "href": "/docs/catalog" },
    "slots": { "": ["Catalog contract"] }
  }
}
```
