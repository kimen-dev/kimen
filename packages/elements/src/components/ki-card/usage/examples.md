The four regions — `media`, `header`, default body and `footer`; supply the heading element yourself, because plain text in the `header` slot carries no heading semantics:

```html
<ki-card>
  <svg slot="media" role="img" aria-label="Storage usage over the last 30 days"
       width="160" height="48" viewBox="0 0 160 48">
    <polyline points="4,40 42,31 80,34 118,17 156,8" fill="none" stroke="currentColor" />
  </svg>
  <h3 slot="header">Storage usage</h3>
  <p>Storage usage increased from 62% to 73% this month.</p>
  <ki-button slot="footer" type="button" variant="secondary">View details</ki-button>
</ki-card>
```

Any subset of regions works — a text-only card is valid:

```html
<ki-card>
  <h3 slot="header">Storage almost full</h3>
  <p>You are using 92% of your plan. Consider archiving old projects.</p>
</ki-card>
```

Place independent actions in the `footer` slot.

```html
<ki-card>
  <h3 slot="header">Invite your team</h3>
  <p>Collaborators can review specs and approve merges.</p>
  <ki-button slot="footer" type="button" variant="primary">Invite</ki-button>
  <ki-button slot="footer" type="button" variant="ghost">Later</ki-button>
</ki-card>
```

Use `href` for a primary destination. Use `interactive` to emit the
`ki-activate` action event. Supply a single text heading for either option
and keep secondary controls in their own slot content.

```html
<ki-card href="/incidents/42" variant="outlined">
  <h3 slot="header">Search index rebuild</h3>
  <p>Scheduled for midnight.</p>
  <ki-button slot="footer" type="button" variant="secondary">Bookmark</ki-button>
</ki-card>

<ki-card interactive variant="filled">
  <h3 slot="header">Preview monthly report</h3>
  <p>Review the new report before publishing it.</p>
</ki-card>
```

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Put one direct anchor in the header slot. After registration, a plain click on the card follows the link. Readers can select body text and use footer controls independently. The anchor owns its name, destination and current state. The card’s `href` and `interactive` are superseded. A card with an `href` attribute and a text heading links after registration.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-card variant="outlined">
  <a slot="header" href="/projects" aria-current="page">Projects</a>
  <p>Browse active and archived work.</p>
</ki-card>
```

A generated link sits inside the heading you supply, such as an `h3`. A direct
anchor supplies its own semantics. To expose a level-three heading with an
authored link, put the heading inside the anchor so the anchor stays a direct
child of the card. Load `@kimen/tokens/css/base` so the heading inherits the card title styles.

```html
<ki-card>
  <a slot="header" href="/projects"><h3>Projects</h3></a>
</ki-card>
```
