import { expect } from 'vitest';

import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import type { KiWorkflowEdge, KiWorkflowNodeData } from './workflow-graph';

const steps = [
  {
    id: 'ticket',
    type: 'Trigger',
    title: 'New ticket',
    x: 0,
    y: 46,
    status: 'done',
    statusText: 'Done · 1.2 s',
  },
  { id: 'classify', type: 'Agent', title: 'Classify ticket', x: 184, y: 46, status: 'running' },
  { id: 'urgent', type: 'Condition', title: 'Urgent?', x: 368, y: 46, status: 'waiting' },
  { id: 'page', type: 'Action', title: 'Page on-call', x: 556, y: 0 },
  { id: 'backlog', type: 'Action', title: 'Add to backlog', x: 556, y: 96 },
] as const satisfies readonly KiWorkflowNodeData[];
const edges = JSON.stringify([
  { from: 'ticket', to: 'classify', state: 'done' },
  { from: 'classify', to: 'urgent', state: 'active' },
  { from: 'urgent', to: 'page', label: 'Yes' },
  { from: 'urgent', to: 'backlog', label: 'No' },
] satisfies KiWorkflowEdge[]);
const editableSteps = [
  { ...steps[4], x: 0, y: 46 },
  { ...steps[2], x: 184 },
  { ...steps[3], x: 368, y: 46 },
];
const editableEdges = JSON.stringify([
  { from: 'backlog', to: 'urgent' },
  { from: 'urgent', to: 'page' },
] satisfies KiWorkflowEdge[]);

export default {
  width: 1100,
  minHeight: 960,
  html: `
    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr)); gap:var(--ki-space-xl);">
      <ki-workflow label="Urgent tickets" selected="classify" edges='${edges}'>
        <ki-button slot="action" size="sm" type="button">Run</ki-button>
      </ki-workflow>
      <ki-workflow label="Edit routing" editable selected="urgent" edges='${editableEdges}'></ki-workflow>
      <ki-workflow label="Ticket routing" list-view edges='${edges}'></ki-workflow>
      <ki-workflow label="Empty workflow"></ki-workflow>
    </div>`,
  prepare: async (wrapper) => {
    const canvases = [
      ...wrapper.querySelectorAll<HTMLKiWorkflowElement>('ki-workflow[edges]:not([list-view])'),
    ];
    const [readOnly, editable] = canvases;
    const list = wrapper.querySelector<HTMLKiWorkflowElement>('ki-workflow[list-view]');
    if (!readOnly || !editable || !list) throw new Error('Missing workflow gallery examples');
    readOnly.nodes = steps;
    editable.nodes = editableSteps;
    list.nodes = steps;

    await expect
      .poll(
        () => ({
          connections: canvases.map(
            (element) => element.shadowRoot?.querySelectorAll('[part="connection"]').length,
          ),
          rows: list.shadowRoot?.querySelector('[part="list"]')?.children.length,
          toggleLabel: list.shadowRoot
            ?.getElementById('toggle-view')
            ?.shadowRoot?.querySelector('button')
            ?.getAttribute('aria-label'),
        }),
        { message: 'Workflow connections, list steps and view toggle have rendered' },
      )
      .toEqual({ connections: [4, 2], rows: steps.length, toggleLabel: 'Show canvas' });
  },
} satisfies VisualGallery;
