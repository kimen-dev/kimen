import { userEvent } from 'vitest/browser';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const gallery = {
  width: 400,
  html: `
    <div style="display:grid;gap:var(--ki-space-xl)">
      <ki-details summary="Who can see my workspace?">Only people you invite.</ki-details>
      <ki-details id="hovered-details" open>
        <h2 slot="summary">Workspace settings</h2>
        Choose who can invite members.
      </ki-details>
      <ki-details disabled summary="Managed by your organization"></ki-details>
      <ki-details dir="rtl" open summary="Export data">Download a CSV of your data.</ki-details>
    </div>
  `,
} satisfies VisualGallery;

export default gallery;

export const detailsVisualGallery = {
  ...gallery,
  prepare: async (wrapper) => {
    const summary = wrapper.querySelector('#hovered-details')?.shadowRoot?.querySelector('summary');
    if (!summary) throw new Error('Missing details summary in visual gallery');
    await userEvent.hover(summary);
  },
} satisfies VisualGallery;
