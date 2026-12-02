import { createContext } from 'react';

export const CheckboxOption = createContext<{
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly onChange: (checked: boolean) => void;
} | null>(null);
