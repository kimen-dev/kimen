# Using ki-workflow

Supply stable step IDs. The `x` and `y` properties locate steps in canvas coordinates. Their array order determines reading order and the endpoints for Home and End. Wait for the element to be registered before setting its JavaScript properties.

```html
<ki-workflow label="Ticket triage" editable></ki-workflow>
<script type="module">
  await customElements.whenDefined('ki-workflow')
  const workflow = document.querySelector('ki-workflow')
  workflow.nodes = [
    { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 0 },
    { id: 'route', type: 'Agent', title: 'Choose queue', x: 192, y: 0 },
  ]
  workflow.edges = [{ from: 'ticket', to: 'route' }]

  workflow.addEventListener('ki-change', ({ detail }) => {
    // Apply the application's authorization and graph rules before accepting.
    workflow.nodes = detail.nodes
    workflow.edges = detail.edges
  })
</script>
```

Omit `nodes` to use direct `ki-workflow-node` children. A text heading in a child needs a `step-id` or native HTML `id`. Guarded specs supply `step-id` and `heading` as props and serialize connections in the `edges` string.
