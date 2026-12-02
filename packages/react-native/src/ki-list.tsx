import {
  listSelectionValue,
  normalizeListSelection,
  preferredSingleRow,
  selectionValues,
} from '#kimen-shared/ki-list-selection';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { announceFeedback } from './feedback-announcement.js';
import { resolveKiListProps } from './generated/ki-list.js';
import type { KiListChangeDetail, KiListProps } from './generated/ki-list.js';
import { KiListItem } from './ki-list-item.js';
import { ListRowContext } from './list-row.js';
import type { ListRow } from './list-row.js';
import { useComponentTheme } from './theme-context.js';

export type { KiListChangeDetail, KiListProps, KiListValue } from './generated/ki-list.js';

type Mode = ReturnType<typeof normalizeListSelection>;
interface ListInput {
  readonly mode: Mode;
  readonly provided: boolean;
  readonly value: KiListChangeDetail['value'];
}
interface ListSelection extends ListInput {
  readonly overrides: ReadonlyMap<string, boolean>;
}
interface ListState {
  readonly rows: ReadonlyMap<string, ListRow>;
  readonly local?: ListSelection | undefined;
  readonly notices: readonly KiListChangeDetail[];
}

function agrees(local: ListSelection, input: ListInput): boolean {
  return (
    local.mode === input.mode && local.provided === input.provided && local.value === input.value
  );
}

function readChoices(state: ListState, input: ListInput) {
  const local = state.local && agrees(state.local, input) ? state.local.overrides : undefined;
  const requested = input.provided ? new Set(selectionValues(input.value)) : undefined;
  // Registration happens during commit. The input index owns order, even after reordering.
  const rows = [...state.rows.values()]
    .sort((left, right) => left.index - right.index)
    .map((row) => ({
      ...row,
      selected:
        input.mode !== 'none' &&
        (local?.get(row.id) ?? (requested ? requested.has(row.value) : row.authoredSelected)),
    }));
  if (input.mode === 'single') {
    const first = rovingFocusIndex(rows, -1, 'first', {
      isFocusable: (row) => row.selected && !row.disabled,
    });
    const preferred = first === null ? undefined : rows[first];
    const chosen = preferredSingleRow(rows, preferred, (row) => !row.disabled);
    for (const row of rows) row.selected = row === chosen;
  }
  return rows;
}

/** Composes native rows and applies selection only when an option activates. */
export function KiList(props: KiListProps): ReactElement {
  const { children, label, onKiChange, provided, selection, value } = resolveKiListProps(props);
  const { tokens, direction } = useComponentTheme('ki-list');
  const mode = normalizeListSelection(selection);
  const input = { mode, provided: provided.value, value };
  const [state, setState] = useState<ListState>(() => ({ rows: new Map(), notices: [] }));
  const previous = useRef<ReadonlySet<string> | undefined>(undefined);
  const density = tokens['ki-density-space-scale'];
  const minimumSpace =
    mode === 'none'
      ? tokens['ki-layout-spacing-zero']
      : tokens['ki-focus-ring-width'] + tokens['ki-focus-ring-offset'];
  const padding = Math.max(minimumSpace, tokens['ki-list-padding'] * density);
  const gap = Math.max(minimumSpace, tokens['ki-list-gap'] * density);
  const heading = label?.trim();
  const elements = Children.toArray(children).filter(
    (child): child is ReactElement => isValidElement(child) && child.type === KiListItem,
  );
  const rows = readChoices(state, input);
  const selected = new Set(rows.filter((row) => row.selected).map((row) => row.id));

  if (state.local && !agrees(state.local, input)) setState({ ...state, local: undefined });

  const register = useCallback((row: ListRow) => {
    setState((current) => {
      const old = current.rows.get(row.id);
      if (
        old?.index === row.index &&
        old.label === row.label &&
        old.value === row.value &&
        old.disabled === row.disabled &&
        old.authoredSelected === row.authoredSelected
      )
        return current;
      const rows = new Map(current.rows).set(row.id, row);
      const local = current.local;
      if (!old || old.authoredSelected === row.authoredSelected || !local?.overrides.has(row.id)) {
        return { ...current, rows };
      }
      const overrides = new Map(local.overrides);
      overrides.delete(row.id);
      return { ...current, rows, local: { ...local, overrides } };
    });
  }, []);

  const unregister = useCallback((id: string) => {
    setState((current) => {
      if (!current.rows.has(id)) return current;
      const rows = new Map(current.rows);
      rows.delete(id);
      if (!current.local?.overrides.has(id)) return { ...current, rows };
      const overrides = new Map(current.local.overrides);
      overrides.delete(id);
      return { ...current, rows, local: { ...current.local, overrides } };
    });
  }, []);

  useEffect(() => {
    if (state.rows.size !== elements.length) return;
    const before = previous.current;
    previous.current = new Set(state.rows.keys());
    if (!before) return;
    for (const row of readChoices(state, input)) {
      if (!before.has(row.id) && row.label) announceFeedback(row.label, false);
    }
  }, [state, elements.length, mode, provided.value, value]);

  useLayoutEffect(() => {
    if (!state.notices.length) return;
    setState((current) => ({ ...current, notices: current.notices.slice(state.notices.length) }));
    for (const notice of state.notices) onKiChange?.(notice);
  }, [onKiChange, state.notices]);

  function activate(id: string): void {
    if (mode === 'none') return;
    setState((current) => {
      const choices = readChoices(current, input);
      const target = choices.find((row) => row.id === id);
      if (!target || target.disabled) return current;
      const next = !target.selected;
      const overrides = new Map(current.local?.overrides);
      for (const row of choices) {
        if (row.id === id) overrides.set(id, next);
        else if (mode === 'single' && next) overrides.set(row.id, false);
      }
      const local = { ...input, overrides };
      const updated = { ...current, local };
      const values = readChoices(updated, input)
        .filter((row) => row.selected && !row.disabled)
        .map((row) => row.value);
      return {
        ...updated,
        notices: [...current.notices, { value: listSelectionValue(mode, values) }],
      };
    });
  }

  return (
    <View
      accessible={false}
      focusable={false}
      accessibilityRole="list"
      accessibilityLabel={heading}
      style={{
        direction,
        backgroundColor: tokens['ki-list-bg'],
        borderRadius: tokens['ki-list-radius'],
        paddingInline: padding,
        paddingBlock: padding,
        gap,
      }}
    >
      {elements.map((child, index) => (
        <ListRowContext.Provider
          key={child.key}
          value={{ index, mode, selected, register, unregister, activate }}
        >
          {child}
        </ListRowContext.Provider>
      ))}
    </View>
  );
}
