type StepState = 'done' | 'current' | 'upcoming' | 'error';

export function resolveStepState(value: string | null, hasCurrent: boolean): StepState {
  switch (value) {
    case 'current':
      return hasCurrent ? 'upcoming' : 'current';
    case 'done':
    case 'error':
      return value;
    default:
      return 'upcoming';
  }
}

export function formatStepSummary(
  current: number,
  total: number,
  summaryLabel: string,
  countLabel: string,
): string {
  return (current ? summaryLabel : countLabel).replace(
    /\{(current|total)\}/gu,
    (_, field: string) => String(field === 'current' ? current : total),
  );
}

export function completedStepHref(
  state: StepState,
  href: string | null | undefined,
  authored: boolean,
): string | undefined {
  return !authored && state === 'done' ? href?.trim() : undefined;
}

export function stepTextOrDefault(text: string | undefined, fallback: string): string {
  const trimmed = text?.trim() ?? '';
  return trimmed.length === 0 ? fallback : trimmed;
}
