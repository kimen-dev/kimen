import type { ReactElement } from 'react';
import { KiStepper } from './ki-stepper.js';
import { KiStep } from './ki-step.js';
import type { KiStepperProps } from './ki-stepper.js';
import type { KiStepProps } from './ki-step.js';

interface WizardProgressProps
  extends Pick<
    KiStepperProps,
    'label' | 'currentLabel' | 'doneLabel' | 'errorLabel' | 'upcomingLabel' | 'summaryLabel'
  > {
  readonly steps: readonly {
    key: string;
    label: string;
    state: NonNullable<KiStepProps['state']>;
    error: string | undefined;
  }[];
}

/** Keep all step markers visible in the wizard, including on narrow screens. */
export function WizardProgress({ steps, ...labels }: WizardProgressProps): ReactElement {
  return (
    <KiStepper {...labels} orientation="vertical">
      {steps.map(({ key, label, state, error }) => (
        <KiStep key={key} state={state} description={error}>
          {label}
        </KiStep>
      ))}
    </KiStepper>
  );
}
