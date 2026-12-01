import { expect } from 'vitest';

import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const steps = `
  <ki-workflow-node step-id="ticket" type="Trigger" heading="New ticket" x="0" y="46" status="done" status-text="Done · 1.2 s"></ki-workflow-node>
  <ki-workflow-node step-id="classify" type="Agent" heading="Classify ticket" x="184" y="46" status="running"></ki-workflow-node>
  <ki-workflow-node step-id="urgent" type="Condition" heading="Urgent?" x="368" y="46" status="waiting"></ki-workflow-node>
  <ki-workflow-node step-id="page" type="Action" heading="Page on-call" x="556" y="0"></ki-workflow-node>
  <ki-workflow-node step-id="backlog" type="Action" heading="Add to backlog" x="556" y="96"></ki-workflow-node>`;
const edges = JSON.stringify([
  { from: 'ticket', to: 'classify', state: 'done' },
  { from: 'classify', to: 'urgent', state: 'active' },
  { from: 'urgent', to: 'page', label: 'Yes' },
  { from: 'urgent', to: 'backlog', label: 'No' },
]);

export default {
  width: 1100,
  minHeight: 960,
  html: `
    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr)); gap:var(--ki-space-xl);">
      <ki-workflow label="Urgent tickets" selected="classify" edges='${edges}'>
        <ki-button slot="action" size="sm" type="button">Run</ki-button>
        ${steps}
      </ki-workflow>
      <ki-workflow label="Edit routing" editable selected="urgent" edges='${edges}'>
        ${steps}
      </ki-workflow>
      <ki-workflow label="Ticket routing" data-example="list" edges='${edges}'>
        ${steps}
      </ki-workflow>
      <ki-workflow label="Empty workflow"></ki-workflow>
    </div>`,
  prepare: async (wrapper) => {
    const canvases = [...wrapper.querySelectorAll('ki-workflow')];
    await expect
      .poll(() =>
        canvases
          .slice(0, 2)
          .map((element) => element.shadowRoot?.querySelectorAll('[part="connection"]').length),
      )
      .toEqual([4, 4]);
    const list = wrapper.querySelector('ki-workflow[data-example="list"]');
    const toggle = () =>
      list?.shadowRoot?.getElementById('toggle-view')?.shadowRoot?.querySelector('button');
    await expect.poll(() => toggle()?.getAttribute('aria-label')).toBe('Show list');
    const button = toggle();
    if (!button) throw new Error('Workflow view control did not render');
    button.click();
    await expect
      .poll(() => list?.shadowRoot?.querySelector('[part="list"]')?.children.length)
      .toBe(5);
  },
} satisfies VisualGallery;
