# Using ki-page-header

Use the default level-one heading at the top of a page. For a generated or embedded section, supply `heading-level="2"` or `"3"`. Give the breadcrumb its own navigation label. The action group moves below the title in a narrow container and wraps in author order.

```html
<ki-page-header heading="Deployments" description="Every release of Billing API.">
  <ki-breadcrumb slot="breadcrumb" label="Location">
    <ki-breadcrumb-item><a href="#projects">Projects</a></ki-breadcrumb-item>
    <ki-breadcrumb-item current>Deployments</ki-breadcrumb-item>
  </ki-breadcrumb>
  <ki-button slot="actions" variant="outline">Settings</ki-button>
  <ki-button slot="actions" variant="primary">Deploy</ki-button>
  <ki-badge slot="meta" size="sm" tone="success">Healthy</ki-badge>
  <ki-tabs slot="tabs" label="Billing API" value="releases">
    <ki-tab value="releases">Releases</ki-tab>
    <ki-tab value="logs">Logs</ki-tab>
  </ki-tabs>
</ki-page-header>
```

Embedded headings use a neutral wrapper and add no banner landmark.
