import { createContext } from 'react';

export const CheckboxOption = createContext<{
  readonly checked: boolean;
  readonly disabled: boolean;
  /** Whether the group submits the selection; if not, each option submits its own. */
  readonly named: boolean;
  readonly onChange: (checked: boolean) => void;
} | null>(null);
