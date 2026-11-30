# Using ki-tour

Give each target an ID in the same document or shadow root. Supply direct `ki-tour-step` children or set the `steps` property in JavaScript. Set `open` from a button when the user is ready. Set `current` to a zero-based index to start at a particular step.

A named non-modal dialog highlights its target, and Back and Next move to available steps. Skip, Finish and Escape end the tour and return focus to the active target when possible. A tour can run inside an open modal when the tour and its target are both inside it. A tour mounted outside the active modal waits until it closes. Listen to `ki-step-change` for navigation and `ki-tour-end` to record the outcome.

```html
<ki-button id="new-run" type="button" size="sm">New run</ki-button>
<ki-button id="import-data" type="button" size="sm" variant="outline">Import data</ki-button>
<ki-button id="share-data" type="button" size="sm" variant="outline">Share</ki-button>
<ki-tour open current="1">
  <ki-tour-step for="new-run" heading="Start a run">Create a new run.</ki-tour-step>
  <ki-tour-step for="import-data" heading="Bring your own data">Import a CSV or connect a database.</ki-tour-step>
  <ki-tour-step for="share-data" heading="Share what you learned">Invite your workspace to view the run.</ki-tour-step>
</ki-tour>
```
