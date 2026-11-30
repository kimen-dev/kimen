import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-wizard-step label="Workspace" description="Give your workspace a name.">
  <ki-input name="workspace" label="Name" value="Studio"></ki-input>
</ki-wizard-step>
<ki-wizard-step label="Review" active="false">Check the workspace settings.</ki-wizard-step>`,
} satisfies VisualGallery;
