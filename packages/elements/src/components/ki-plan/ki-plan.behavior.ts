interface PlanStep {
  text: string;
  state: 'pending' | 'todo' | 'running' | 'done' | 'failed' | 'skipped';
  detail?: string;
}

const stepStates = new Set<PlanStep['state']>([
  'pending',
  'todo',
  'running',
  'done',
  'failed',
  'skipped',
]);

export function isStep(value: unknown): value is PlanStep {
  return (
    !!value &&
    typeof value === 'object' &&
    'text' in value &&
    typeof value.text === 'string' &&
    value.text.trim() !== '' &&
    'state' in value &&
    stepStates.has(value.state as PlanStep['state']) &&
    (!('detail' in value) || value.detail === undefined || typeof value.detail === 'string')
  );
}

export function completedSteps(steps: readonly PlanStep[]): number {
  return steps.filter((step) => step.state === 'done').length;
}

export function runningSteps(steps: readonly PlanStep[], template: string): string {
  return steps
    .map((step, index) =>
      step.state === 'running'
        ? template
            .replaceAll('{step}', () => step.text)
            .replaceAll('{number}', String(index + 1))
            .replaceAll('{total}', String(steps.length))
        : '',
    )
    .filter(Boolean)
    .join(' ');
}
