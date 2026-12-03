interface Step {
  readonly id: string;
}

interface StepReader<Entry> {
  validate(): Promise<boolean>;
  getFormData(): Promise<Iterable<Entry>>;
}

export function wizardActiveIndex(steps: readonly Step[], current?: string): number {
  return Math.max(
    0,
    steps.findIndex(({ id }) => id === current),
  );
}

export function uniqueWizardSteps<T extends Step>(
  steps: readonly T[],
  fallback: (step: T, reserved: ReadonlySet<string>) => string,
): T[] {
  const reserved = new Set(steps.map(({ id }) => id));
  const seen = new Set<string>();
  return steps.map((step) => {
    if (step.id && !seen.has(step.id)) {
      seen.add(step.id);
      return step;
    }
    const id = fallback(step, reserved);
    reserved.add(id);
    return { ...step, id };
  });
}

export function wizardStepState(
  id: string,
  current: boolean,
  invalid: string | undefined,
  completed: ReadonlySet<string>,
): 'current' | 'error' | 'done' | 'upcoming' {
  if (current) return 'current';
  if (invalid === id) return 'error';
  return completed.has(id) ? 'done' : 'upcoming';
}

export async function readWizardEntries<T extends Step, Entry>(
  steps: readonly T[],
  read: (step: T) => StepReader<Entry> | undefined,
): Promise<{ invalid: string } | { entries: Entry[] } | undefined> {
  const entries: Entry[] = [];
  for (const step of steps) {
    const reader = read(step);
    if (!reader) return undefined;
    if (!(await reader.validate())) return { invalid: step.id };
    for (const entry of await reader.getFormData()) entries.push(entry);
  }
  return { entries };
}
