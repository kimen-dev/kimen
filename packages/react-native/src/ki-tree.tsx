import { shouldRequestTreeChildren } from '#kimen-shared/ki-tree-item-loading';
import { canExpandTreeRow } from '#kimen-shared/ki-tree-selection';
import { useLayoutEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { resolveKiTreeProps } from './generated/ki-tree.js';
import type { KiTreeProps } from './generated/ki-tree.js';
import { useLocalizer } from './locale-text.js';
import { NavigationName } from './navigation-accessibility.js';
import { useComponentTheme } from './theme-context.js';
import { TreeItemContext } from './tree-item-context.js';
import { readTreeRoster, sameTreeInputs, treeInputs } from './tree-roster.js';
import type { NativeTreeRow, TreeInputs } from './tree-roster.js';

export type { KiTreeProps } from './generated/ki-tree.js';

type Notice = { key: string; expanded: boolean } | { selectedItems: readonly { key: string }[] };

export function KiTree(props: KiTreeProps) {
  const { children, label, onKiSelectionChange, selection, testID } = resolveKiTreeProps(props);
  const localized = useLocalizer('ki-tree');
  const { direction, tokens } = useComponentTheme('ki-tree');
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState<number>();
  const padding = tokens['ki-tree-padding'];
  const border = tokens['ki-tree-edge-width'];
  const availableWidth = (width ?? windowWidth) - 2 * (padding + border);
  const [state, setState] = useState<{ inputs: TreeInputs; notices: readonly Notice[] }>(() => ({
    inputs: new Map(),
    notices: [],
  }));
  const loads = useRef(new Map<string, 'pending' | 'complete'>());
  const delivered = useRef<readonly Notice[] | null>(null);
  const rows = readTreeRoster(children, state.inputs, selection);
  const inputs = treeInputs(rows);
  if (!sameTreeInputs(state.inputs, inputs)) setState({ ...state, inputs });

  function select(key: string) {
    setState((prior) => {
      const before = readTreeRoster(children, prior.inputs, selection);
      if (
        !before.some((row) => row.key === key && !row.disabled && row.visible) ||
        selection === 'none'
      )
        return prior;
      const next = readTreeRoster(children, prior.inputs, selection, key);
      const selectedItems = next
        .filter((row) => row.checked === 'true')
        .map((row) => ({ key: row.key }));
      const old = before.filter((row) => row.checked === 'true');
      if (
        selectedItems.length === old.length &&
        selectedItems.every((row, i) => row.key === old[i]?.key)
      )
        return prior;
      return { inputs: treeInputs(next), notices: [...prior.notices, { selectedItems }] };
    });
  }

  function disclose(row: NativeTreeRow, expanded: boolean) {
    setState((prior) => {
      const last = prior.inputs.get(row.key);
      if (!last || !canExpandTreeRow({ ...row, expanded: last.expanded }, expanded)) return prior;
      return {
        inputs: new Map(prior.inputs).set(row.key, { ...last, expanded }),
        notices: [...prior.notices, { key: row.key, expanded }],
      };
    });
  }

  useLayoutEffect(() => {
    if (state.notices.length && delivered.current !== state.notices) {
      delivered.current = state.notices;
      setState((prior) => ({ ...prior, notices: prior.notices.slice(state.notices.length) }));
      for (const notice of state.notices) {
        if ('selectedItems' in notice) onKiSelectionChange?.(notice);
        else {
          const item = rows.find((row) => row.key === notice.key)?.item;
          const notify = notice.expanded ? item?.onKiExpand : item?.onKiCollapse;
          notify?.({ item: { key: notice.key } });
        }
      }
    }
    for (const key of loads.current.keys()) if (!inputs.has(key)) loads.current.delete(key);
    for (const row of rows) {
      const load = loads.current.get(row.key);
      if (load === 'pending' && (!row.item.lazy || row.children.length > 0))
        loads.current.set(row.key, 'complete');
      if (
        shouldRequestTreeChildren(
          load !== undefined,
          row.expanded,
          row.item.lazy,
          row.disabled,
          row.children.length,
        )
      ) {
        loads.current.set(row.key, 'pending');
        row.item.onKiLoad?.({ item: { key: row.key } });
      }
    }
  });

  return (
    <View
      testID={testID}
      onLayout={({ nativeEvent }) => {
        setWidth(nativeEvent.layout.width);
      }}
      style={{
        direction,
        backgroundColor: tokens['ki-tree-bg'],
        borderRadius: tokens['ki-tree-radius'],
        padding,
        gap: tokens['ki-tree-row-gap'],
        borderColor: tokens['ki-outline-control'],
        borderWidth: border,
      }}
    >
      <NavigationName label={localized('label', label)} role="group" />
      {rows
        .filter((row) => row.visible)
        .map((row) => (
          <TreeItemContext.Provider
            key={row.key}
            value={{
              mode: selection,
              label: row.label,
              level: row.level,
              availableWidth,
              branch: row.branch,
              expanded: row.expanded,
              checked: row.checked,
              loading:
                row.expanded &&
                row.item.lazy &&
                row.children.length === 0 &&
                !row.disabled &&
                loads.current.get(row.key) !== 'complete',
              select: () => {
                select(row.key);
              },
              disclose: (next) => {
                disclose(row, next);
              },
            }}
          >
            {row.node}
          </TreeItemContext.Provider>
        ))}
    </View>
  );
}
