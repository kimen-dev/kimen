// @spec:241-ki-workflow
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement } from '../../../dist/components/ki-workflow.js';
import type { KiWorkflowEdge, KiWorkflowNodeData } from './workflow-graph';

it('preserves the graph assigned before the workflow is defined', async () => {
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  document.head.append(styles);
  const workflow = document.createElement('ki-workflow');
  const nodes = [
    { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 0 },
    { id: 'queue', type: 'Agent', title: 'Choose queue', x: 192, y: 0 },
    { id: 'reply', type: 'Action', title: 'Draft reply', x: 384, y: 0 },
  ] satisfies KiWorkflowNodeData[];
  const edges = [
    { from: 'ticket', to: 'queue' },
    { from: 'queue', to: 'reply' },
  ] satisfies KiWorkflowEdge[];
  try {
    expect(customElements.get('ki-workflow')).toBeUndefined();
    workflow.nodes = nodes;
    workflow.edges = edges;
    document.body.append(workflow);
    defineCustomElement();

    await expect.element(page.getByRole('group', { name: 'Agent, Choose queue' })).toBeVisible();
    const parts = (part: string) =>
      workflow.shadowRoot?.querySelectorAll(`[part="${part}"]`).length;
    await expect.poll(() => parts('step')).toBe(3);
    await expect.poll(() => parts('connection')).toBe(2);
    expect(workflow.nodes).toBe(nodes);
    expect(workflow.edges).toEqual(edges);

    workflow.nodes = nodes.slice(0, 2);
    await expect.poll(() => parts('step')).toBe(2);
    await expect.poll(() => parts('connection')).toBe(1);
  } finally {
    workflow.remove();
    styles.remove();
  }
});
