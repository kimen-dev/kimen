`tone` declares semantic intent and `label` exposes the dot as a named non-interactive image; an unrecognized tone keeps the neutral appearance:

```html
<ki-status tone="success" label="Online"></ki-status>
<ki-status tone="danger" label="Build failing"></ki-status>
```

Without a `label` the dot is decorative and contributes nothing to the accessibility tree — adjacent visible text must then carry the meaning (color is never the only carrier, WCAG 1.4.1):

```html
<p><ki-status tone="success"></ki-status> Online</p>
```

Use the avatar's `status` slot to center a labeled presence dot on its lower trailing edge. The optional `ring` separates the dot from the portrait without shifting layout.

```html
<ki-avatar label="Ana García" src="avatar.png" size="lg">
  <ki-status slot="status" tone="success" label="Online" ring></ki-status>
</ki-avatar>
```
