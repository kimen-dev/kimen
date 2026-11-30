# Using ki-split-panel

Name the separator for the pane it controls. The arrow keys resize it. Shift increases the step, Home and End reach the configured limits, and Enter toggles the start pane. To persist the layout, save `event.detail.position` and `event.detail.collapsed` from `ki-resize` in your app. Give a vertical split a block size so its panes can scroll independently.

```html
<ki-split-panel position="40" min="25" max="75" handle-label="Resize ticket list" style="block-size: 7rem">
  <section slot="start" aria-label="Tickets">Search index is stale</section>
  <section slot="end" aria-label="Ticket details">The search cache is refreshing.</section>
</ki-split-panel>
```

The separator also has a Resize options button. Choose the minimum, 25%, 50%, 75%, or the maximum, or collapse or restore either pane. Presets respect the configured limits. Save `event.detail.endCollapsed ?? false` alongside the position and start-pane collapse flag to persist an end-pane collapse.
