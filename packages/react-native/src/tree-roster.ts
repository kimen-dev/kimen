import { reconcileTreeChecks, type TreeCheck } from '#kimen-shared/ki-tree-selection';
import { Children, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { resolveKiTreeItemProps } from './generated/ki-tree-item.js';
import type { KiTreeItemProps } from './generated/ki-tree-item.js';
import type { KiTreeProps } from './generated/ki-tree.js';
import { treeItem } from './tree-item-context.js';

interface TreeInput {
  authoredExpanded: boolean | undefined;
  authoredSelected: boolean | undefined;
  expanded: boolean;
  checked: TreeCheck;
}

export interface NativeTreeRow extends TreeInput {
  key: string;
  node: ReactElement<KiTreeItemProps>;
  item: ReturnType<typeof resolveKiTreeItemProps>;
  parent: NativeTreeRow | undefined;
  children: NativeTreeRow[];
  label: ReactNode;
  disabled: boolean;
  branch: boolean;
  visible: boolean;
  level: number;
}

export type TreeInputs = ReadonlyMap<string, TreeInput>;

function isItem(node: ReactNode): node is ReactElement<KiTreeItemProps> {
  return (
    isValidElement(node) && typeof node.type === 'function' && Object.hasOwn(node.type, treeItem)
  );
}

export function readTreeRoster(
  children: ReactNode,
  previous: TreeInputs,
  mode: NonNullable<KiTreeProps['selection']>,
  selection?: string,
): NativeTreeRow[] {
  const rows: NativeTreeRow[] = [];
  const requested: NativeTreeRow[] = [];
  const keys = new Set<string>();
  function read(
    nodes: ReactNode,
    level: number,
    visible: boolean,
    parent?: NativeTreeRow,
  ): NativeTreeRow[] {
    return Children.toArray(nodes)
      .filter(isItem)
      .map((node) => {
        const item = resolveKiTreeItemProps(node.props);
        const key = item.itemKey;
        if (typeof key !== 'string' || !key.trim() || keys.has(key))
          throw new Error('KiTreeItem requires a unique, nonempty itemKey within its tree.');
        keys.add(key);
        const old = previous.get(key);
        const authoredExpanded = item.provided.expanded ? item.expanded : undefined;
        const authoredSelected = item.provided.selected ? item.selected : undefined;
        const parts = Children.toArray(item.children);
        const descendants = parts.filter(isItem);
        const row: NativeTreeRow = {
          key,
          node,
          item,
          level,
          visible,
          parent,
          authoredExpanded,
          authoredSelected,
          children: [],
          label: parts.filter((part) => !isItem(part)),
          disabled: item.disabled,
          branch: item.lazy || descendants.length > 0,
          expanded: old && old.authoredExpanded === authoredExpanded ? old.expanded : item.expanded,
          checked:
            old && old.authoredSelected === authoredSelected
              ? old.checked
              : item.selected
                ? 'true'
                : 'false',
        };
        rows.push(row);
        if (key === selection) {
          row.checked = mode === 'single' || row.checked !== 'true' ? 'true' : 'false';
          requested.push(row);
        } else if (
          !row.disabled &&
          old?.authoredSelected !== authoredSelected &&
          (old?.checked === 'true') !== item.selected
        ) {
          requested.push(row);
        }
        row.children = read(descendants, level + 1, visible && row.expanded, row);
        return row;
      });
  }
  read(children, 1, true);
  if (mode !== 'none') reconcileTreeChecks(rows, mode, requested);
  return rows;
}

export function treeInputs(rows: readonly NativeTreeRow[]): TreeInputs {
  return new Map(
    rows.map(({ key, authoredExpanded, authoredSelected, expanded, checked }) => [
      key,
      { authoredExpanded, authoredSelected, expanded, checked },
    ]),
  );
}

export function sameTreeInputs(a: TreeInputs, b: TreeInputs): boolean {
  if (a.size !== b.size) return false;
  for (const [key, next] of b) {
    const old = a.get(key);
    if (
      !old ||
      old.authoredExpanded !== next.authoredExpanded ||
      old.authoredSelected !== next.authoredSelected ||
      old.expanded !== next.expanded ||
      old.checked !== next.checked
    )
      return false;
  }
  return true;
}
