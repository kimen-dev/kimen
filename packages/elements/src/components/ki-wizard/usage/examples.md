# Using ki-wizard

Give each direct step a stable `step-id` and a visible label. Read or set
`current` to identify a step. Back preserves entered answers. Next checks the
current step in linear mode. Finish validates every step and emits their native
entries as `event.detail.formData` on `ki-finish`. If an earlier step has an
error, the wizard returns to that step and focuses the first invalid field.

The active step is a named region. Navigation focuses the new heading and
the status text reports progress. Set `steps` in JavaScript to supply an
ordered array of IDs and labels with optional field schemas.

In a guarded spec, author steps as child nodes and bind Finish with
`collect` to identify the fields included in the action.

```html
<ki-wizard label="Set up a workspace">
  <ki-wizard-step step-id="workspace" label="Workspace" description="Give your workspace a name.">
    <ki-input name="workspace" label="Name" value="Studio" required></ki-input>
  </ki-wizard-step>
  <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
</ki-wizard>
```
