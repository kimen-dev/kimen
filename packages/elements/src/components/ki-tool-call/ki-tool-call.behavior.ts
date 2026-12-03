export const toolStatusTones = {
  pending: 'neutral',
  running: 'info',
  done: 'success',
  failed: 'danger',
  approval: 'warning',
} as const;

type KiToolCallStatus = keyof typeof toolStatusTones;

export function visibleStatus(status: KiToolCallStatus): KiToolCallStatus {
  return Object.hasOwn(toolStatusTones, status) ? status : 'pending';
}

export function toolCallExpanded(open: boolean | undefined, status: KiToolCallStatus): boolean {
  return open ?? status === 'failed';
}

export function canRetryToolCall(status: KiToolCallStatus, retryable: boolean): boolean {
  return status === 'failed' && retryable;
}
