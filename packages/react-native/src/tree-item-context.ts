import type { TreeCheck } from '#kimen-shared/ki-tree-selection';
import { createContext } from 'react';
import type { ReactNode } from 'react';
import type { KiTreeProps } from './generated/ki-tree.js';

export const treeItem = Symbol();
export const TreeItemContext = createContext<{
  mode: NonNullable<KiTreeProps['selection']>;
  label: ReactNode;
  level: number;
  availableWidth: number;
  branch: boolean;
  expanded: boolean;
  checked: TreeCheck;
  loading: boolean;
  select: () => void;
  disclose: (expanded: boolean) => void;
} | null>(null);
