import { createContext } from 'react';
import type { KiWizardStepProps } from './generated/ki-wizard-step.js';

export type WizardStepController = NonNullable<
  Parameters<Extract<NonNullable<KiWizardStepProps['wizardStepRef']>, (value: never) => unknown>>[0]
>;

export interface WizardRegistration {
  readonly identity: string;
  readonly id: string;
  readonly label: string;
  readonly order: number;
  readonly controller: WizardStepController;
}

interface WizardPosition {
  readonly order: number;
  readonly selection?: string | undefined;
  readonly register: (step: WizardRegistration) => () => void;
  readonly submit: (identity: string) => void;
}

export const WizardPosition = createContext<WizardPosition | null>(null);

/** Recognize an authored native step without importing the schema renderer. */
export const wizardStepViews = new WeakSet();
