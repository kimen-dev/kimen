# Using ki-wizard-step

Place steps directly inside `ki-wizard`. Provide a stable `step-id` or HTML
`id`, a label, and either authored controls or a `schema` property. The wizard
manages visibility and focuses the heading when this step becomes active.

```html
<ki-wizard label="Set up a workspace">
  <ki-wizard-step step-id="workspace" label="Workspace" description="Give your workspace a name.">
    <ki-input name="workspace" label="Name" value="Studio" required></ki-input>
  </ki-wizard-step>
  <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
</ki-wizard>
```
