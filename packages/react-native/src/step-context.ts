import { stepTextOrDefault } from '#kimen-shared/stepper-state';
import { createContext } from 'react';
import { resolveKiStepperProps } from './generated/ki-stepper.js';
import type { KiStepProps } from './generated/ki-step.js';

type StepState = NonNullable<KiStepProps['state']>;
type StepperLabels = Pick<
  ReturnType<typeof resolveKiStepperProps>,
  'countLabel' | 'summaryLabel' | 'doneLabel' | 'currentLabel' | 'upcomingLabel' | 'errorLabel'
>;

const defaults = resolveKiStepperProps({ label: '' });

export function stepperLabels(
  labels: StepperLabels,
): Record<StepState | 'summary' | 'count', string> {
  return {
    done: stepTextOrDefault(labels.doneLabel, defaults.doneLabel ?? ''),
    current: stepTextOrDefault(labels.currentLabel, defaults.currentLabel ?? ''),
    upcoming: stepTextOrDefault(labels.upcomingLabel, defaults.upcomingLabel ?? ''),
    error: stepTextOrDefault(labels.errorLabel, defaults.errorLabel ?? ''),
    summary: stepTextOrDefault(labels.summaryLabel, defaults.summaryLabel ?? ''),
    count: stepTextOrDefault(labels.countLabel, defaults.countLabel ?? ''),
  };
}

export const defaultStepLabels = stepperLabels(defaults);

export const StepContext = createContext<{
  readonly state: StepState;
  readonly label: string;
  readonly index: number;
  readonly horizontal: boolean;
  readonly availableWidth: number;
  readonly ends: boolean;
} | null>(null);
