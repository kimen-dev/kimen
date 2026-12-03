import { createContext } from 'react';

interface DescriptionFlow {
  readonly stacked: boolean;
  readonly columns: boolean;
  readonly compact: boolean;
  readonly separator: boolean;
  readonly basis?: number | undefined;
}

export const DescriptionFlowContext = createContext<DescriptionFlow>({
  stacked: false,
  columns: false,
  compact: false,
  separator: false,
});
