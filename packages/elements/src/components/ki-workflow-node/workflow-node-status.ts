export type KiWorkflowNodeStatus = 'done' | 'running' | 'waiting' | 'failed';

export function workflowStatus(
  status: KiWorkflowNodeStatus | undefined,
  text: string | undefined,
  labels: Record<KiWorkflowNodeStatus, string>,
): string {
  if (text) return text;
  return status && Object.hasOwn(labels, status) ? labels[status] : '';
}
