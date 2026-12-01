import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-wizard label="Set up a workspace">
  <ki-wizard-step step-id="workspace" label="Workspace" description="Give your workspace a name.">
    <ki-input name="workspace" label="Name" value="Studio" required></ki-input>
  </ki-wizard-step>
  <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
</ki-wizard><ki-wizard label="Review a workspace" current="review" status-label="Saved as draft">
  <ki-wizard-step step-id="workspace" label="Workspace" description="Give your workspace a name.">
    <ki-input name="workspace" label="Name" value="Studio" required></ki-input>
  </ki-wizard-step>
  <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
</ki-wizard>`,
} satisfies VisualGallery;
