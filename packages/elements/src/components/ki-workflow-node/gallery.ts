import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `
    <div style="display:flex; flex-wrap:wrap; gap:var(--ki-space-xl);">
      <ki-workflow-node type="Trigger" heading="New ticket"></ki-workflow-node>
      <ki-workflow-node type="Agent" heading="Classify ticket" selected status="running"></ki-workflow-node>
      <ki-workflow-node type="Action" heading="Page on-call" status="done" status-text="Done · 1.2 s"></ki-workflow-node>
      <ki-workflow-node type="Action" heading="Create follow-up" status="waiting"></ki-workflow-node>
      <ki-workflow-node type="Action" heading="Send notification" status="failed"></ki-workflow-node>
    </div>`,
} satisfies VisualGallery;
