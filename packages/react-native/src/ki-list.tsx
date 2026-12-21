import { useAuthoredField, useFormDisabled } from './form-controller.js';
import type { ComponentRef } from 'react';
import {
  listSelectionValue,
  normalizeListSelection,
  preferredSingleRow,
  selectionValues,
} from '#kimen-shared/ki-list-selection';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { authoredChildren } from './authored-children.js';
import { announceFeedback } from './feedback-announcement.js';
import { resolveKiListProps } from './generated/ki-list.js';
import type { KiListChangeDetail, KiListProps, KiListValue } from './generated/ki-list.js';
import { KiListItem } from './ki-list-item.js';
import type { KiListItemProps } from './generated/ki-list-item.js';
import { authoredChildKey } from './authored-child-key.js';
import { listRowIdentity, ListRowContext } from './list-row.js';
import type { ListRow } from './list-row.js';
import { separatorBoundary } from './separator-paint.js';
import { useComponentTheme } from './theme-context.js';

export type { KiListChangeDetail, KiListProps, KiListValue } from './generated/ki-list.js';

type Mode = ReturnType<typeof normalizeListSelection>;
interface ListInput {
  readonly provided: boolean;
  readonly value: KiListValue;
}
interface Choice extends ListRow {
  readonly selected: boolean;
  readonly initialSelected: boolean;
}
interface PendingWrite {
  readonly values: ReadonlySet<string>;
  readonly replace: boolean;
}
interface ListState {
  readonly rows: ReadonlyMap<string, Choice>;
  readonly input?: ListInput | undefined;
  readonly pending?: PendingWrite | undefined;
  readonly preferred?: string | undefined;
  readonly notices: readonly KiListChangeDetail[];
}

function inReadingOrder(rows: ReadonlyMap<string, Choice>): Choice[] {
  return [...rows.values()].sort((left, right) => left.index - right.index);
}

function normalizeChoices(state: ListState, mode: Mode): ListState {
  if (mode === 'none') return state;
  const { pending } = state;
  const unmatched = new Set(pending?.values);
  const rows = inReadingOrder(state.rows).map((row) => {
    if (!pending) return row;
    const matches = row.value !== undefined && pending.values.has(row.value);
    if (row.value !== undefined) unmatched.delete(row.value);
    const selected = matches || (!pending.replace && row.selected);
    return selected === row.selected ? row : { ...row, selected };
  });
  const first =
    mode === 'single'
      ? rovingFocusIndex(rows, -1, 'first', {
          isFocusable: (row) => row.selected && !row.disabled,
        })
      : null;
  const preferred = rows.find((row) => row.id === state.preferred);
  const chosen =
    mode === 'single'
      ? preferredSingleRow(
          rows,
          preferred?.selected ? preferred : first === null ? undefined : rows[first],
          (row) => !row.disabled,
        )
      : undefined;
  const next = new Map(
    rows.map((row) => [
      row.id,
      mode === 'single' && row.selected !== (row === chosen)
        ? { ...row, selected: row === chosen }
        : row,
    ]),
  );
  if (
    !state.preferred &&
    !pending?.replace &&
    (!pending || pending.values.size === unmatched.size) &&
    rows.every((row) => state.rows.get(row.id) === next.get(row.id))
  )
    return state;
  return {
    ...state,
    rows: next,
    preferred: undefined,
    pending: unmatched.size ? { values: unmatched, replace: false } : undefined,
  };
}

function applyHostWrite(state: ListState, input: ListInput): ListState {
  return {
    ...state,
    input,
    preferred: undefined,
    pending: input.provided
      ? { values: new Set(selectionValues(input.value)), replace: true }
      : undefined,
  };
}

interface InferredRowKey {
  readonly value: string;
  readonly label: string;
  readonly key: string;
}

function useListRowKeys(elements: readonly ReactElement<KiListItemProps>[], mode: Mode) {
  const [committed, setCommitted] = useState<{
    rows: readonly InferredRowKey[];
    next: number;
  }>({ rows: [], next: 0 });
  const identities = elements.map((child) =>
    mode === 'none' || authoredChildKey(child.key) !== undefined
      ? undefined
      : listRowIdentity(child.props),
  );
  const unused = new Map<string, Set<InferredRowKey>>();
  for (const row of committed.rows) {
    const sameValue = unused.get(row.value) ?? new Set<InferredRowKey>();
    sameValue.add(row);
    unused.set(row.value, sameValue);
  }
  const unmatched = new Map<string, number>();
  const matches = identities.map((item) => {
    if (!item) return;
    const candidates = unused.get(item.value);
    const exact = candidates && [...candidates].find((row) => row.label === item.label);
    if (exact) candidates.delete(exact);
    else unmatched.set(item.value, (unmatched.get(item.value) ?? 0) + 1);
    return exact;
  });

  let next = committed.next;
  const rows: InferredRowKey[] = [];
  const keys = elements.map((child, index) => {
    const item = identities[index];
    if (!item) return child.key;
    // Carry a label edit forward only when one old and one new row share the value.
    const candidates = unused.get(item.value);
    const reused =
      matches[index] ??
      (candidates?.size === 1 && unmatched.get(item.value) === 1
        ? candidates.values().next().value
        : undefined);
    const key = reused?.key ?? `inferred:${String(next++)}`;
    rows.push({ ...item, key });
    return key;
  });
  // Store committed matches. Render retries start from the same key allocation.
  useLayoutEffect(() => {
    if (
      rows.length !== committed.rows.length ||
      rows.some((row, index) => {
        const previous = committed.rows[index];
        return (
          row.key !== previous?.key || row.label !== previous.label || row.value !== previous.value
        );
      })
    ) {
      setCommitted({ rows, next });
    }
  });
  return keys;
}

/** Composes native rows and applies selection only when an option activates. */
export function KiList(props: KiListProps): ReactElement {
  const { children, label, name, onKiChange, provided, required, selection, value, testID } =
    resolveKiListProps(props);
  const { tokens, direction, theme, increasedContrast } = useComponentTheme('ki-list');
  const mode = normalizeListSelection(selection);
  const disabled = useFormDisabled();
  const layoutTarget = useRef<ComponentRef<typeof View>>(null);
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
  const zero = tokens['ki-layout-spacing-zero'];
  const dividerWidth = tokens['ki-list-item-divider-width'];
  const dividerInk = tokens['ki-list-item-divider-color'];
  // The standard decorative hairlines fall below the native 3:1 boundary floor.
  const dividerColor =
    dividerInk === tokens['ki-outline-base-em'] || dividerInk === tokens['ki-outline-med-em']
      ? tokens['ki-outline-strong']
      : dividerInk;
  const divider = dividerWidth > zero && {
    ...separatorBoundary(dividerWidth, dividerColor),
    // Keep the boundary on the list backdrop, beyond the choice's focus ring.
    marginBlockStart: mode === 'none' ? undefined : minimumSpace + dividerWidth,
  };
  const elements = authoredChildren(children).filter(
    (child): child is ReactElement<KiListItemProps> =>
      isValidElement<KiListItemProps>(child) && child.type === KiListItem,
  );
  const keys = useListRowKeys(elements, mode);
  const selected = new Set(
    mode === 'none'
      ? []
      : [...state.rows.values()].filter((row) => row.selected).map((row) => row.id),
  );

  const rows = inReadingOrder(state.rows);
  const values = rows.flatMap((row) =>
    !row.disabled && row.selected && row.value !== undefined ? [row.value] : [],
  );
  const field = useAuthoredField({
    name,
    label,
    target: rows.find((row) => !row.disabled)?.focusTarget,
    layoutTarget,
    disabled: disabled || mode === 'none',
    value: listSelectionValue(mode, values) ?? undefined,
    invalid: required && values.length === 0,
    reset: () => {
      setState((current) => {
        const reset = { ...current, notices: [] };
        const restored = provided.value
          ? applyHostWrite(reset, { provided: true, value })
          : {
              ...reset,
              pending: undefined,
              preferred: undefined,
              rows: new Map(
                inReadingOrder(current.rows).map((row) => [
                  row.id,
                  { ...row, selected: row.initialSelected },
                ]),
              ),
            };
        return normalizeChoices(restored, mode);
      });
    },
  });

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
      const edited = old !== undefined && old.authoredSelected !== row.authoredSelected;
      const selected =
        row.value !== undefined && (!old || edited ? row.authoredSelected : old.selected);
      return {
        ...current,
        rows: new Map(current.rows).set(row.id, {
          ...row,
          selected,
          initialSelected: old?.initialSelected ?? row.authoredSelected,
        }),
        preferred: edited && selected ? row.id : current.preferred,
      };
    });
  }, []);

  const unregister = useCallback((id: string) => {
    setState((current) => {
      if (!current.rows.has(id)) return current;
      const rows = new Map(current.rows);
      rows.delete(id);
      return { ...current, rows };
    });
  }, []);

  useLayoutEffect(() => {
    // Child layout effects register the committed row instances before this
    // update consumes the host write, including a same-size replacement.
    setState((current) => {
      const written =
        current.input?.provided === provided.value && current.input.value === value
          ? current
          : applyHostWrite(current, { provided: provided.value, value });
      return written.rows.size === elements.length ? normalizeChoices(written, mode) : written;
    });
  }, [elements.length, mode, provided.value, state.rows, value]);

  useEffect(() => {
    if (state.rows.size !== elements.length) return;
    const before = previous.current;
    previous.current = new Set(state.rows.keys());
    if (!before) return;
    for (const row of inReadingOrder(state.rows)) {
      if (!before.has(row.id) && row.label) announceFeedback(row.label, false);
    }
  }, [state.rows, elements.length]);

  useLayoutEffect(() => {
    if (!state.notices.length) return;
    setState((current) => ({ ...current, notices: current.notices.slice(state.notices.length) }));
    for (const notice of state.notices) onKiChange?.(notice);
  }, [onKiChange, state.notices]);

  function activate(id: string): void {
    if (mode === 'none' || disabled) return;
    field.clearError();
    setState((current) => {
      const target = current.rows.get(id);
      if (!target || target.disabled) return current;
      const selected = !target.selected;
      const updated = normalizeChoices(
        {
          ...current,
          rows: new Map(current.rows).set(id, { ...target, selected }),
          preferred: selected ? id : undefined,
          pending: undefined,
        },
        mode,
      );
      const values = inReadingOrder(updated.rows).flatMap((row) =>
        row.selected && !row.disabled && row.value !== undefined ? [row.value] : [],
      );
      return {
        ...updated,
        notices: [...current.notices, { value: listSelectionValue(mode, values) }],
      };
    });
  }

  return (
    <View
      testID={testID}
      ref={layoutTarget}
      onLayout={field.onLayout}
      accessibilityHint={field.error}
      accessible={false}
      focusable={false}
      accessibilityRole="list"
      accessibilityLabel={heading}
      style={{
        direction,
        backgroundColor: tokens['ki-list-bg'],
        borderColor: tokens['ki-list-border-color'],
        borderWidth:
          theme === 'material3' && !increasedContrast ? zero : tokens['ki-layout-border-width'],
        borderRadius: tokens['ki-list-radius'],
        paddingInline: padding,
        paddingBlock: padding,
        gap,
      }}
    >
      {elements.map((child, index) => (
        <ListRowContext.Provider
          key={keys[index]}
          value={{ index, mode, selected, register, unregister, activate }}
        >
          <View pointerEvents="box-none">
            {cloneElement(child, { key: keys[index] })}
            {divider && index < elements.length - 1 && (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={divider}
              />
            )}
          </View>
        </ListRowContext.Provider>
      ))}
    </View>
  );
}
