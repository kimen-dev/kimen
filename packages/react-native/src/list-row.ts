import { createContext } from 'react';

export interface ListRow {
  readonly id: string;
  readonly index: number;
  readonly label: string;
  readonly value: string | undefined;
  readonly disabled: boolean;
  readonly authoredSelected: boolean;
}

export interface ListRowContextValue {
  readonly index: number;
  readonly mode: 'none' | 'single' | 'multiple';
  readonly selected: ReadonlySet<string>;
  readonly register: (row: ListRow) => void;
  readonly unregister: (id: string) => void;
  readonly activate: (id: string) => void;
}

export const ListRowContext = createContext<ListRowContextValue | null>(null);
