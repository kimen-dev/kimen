import { adjacentIndex, positionAnnouncement } from '#kimen-shared/ki-chip-group-keyboard';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useAnnouncement } from './activity.js';
import { ChipGroupItemContext } from './chip-group-context.js';
import { FieldGroupLabel } from './field-ui.js';
import { resolveKiChipGroupProps } from './generated/ki-chip-group.js';
import type { KiChipGroupProps, KiChipReorderDetail } from './generated/ki-chip-group.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { KiChipProps } from './generated/ki-chip.js';
import { KiChip } from './ki-chip.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export type { KiChipGroupProps, KiChipReorderDetail } from './generated/ki-chip-group.js';

export function KiChipGroup(props: KiChipGroupProps): ReactElement {
  const options = resolveKiChipGroupProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-chip-group');
  const authored = Children.toArray(options.children).flatMap((child) =>
    isValidElement<KiChipProps>(child) && child.type === KiChip && child.key !== null
      ? [{ child, id: child.key, chip: resolveKiChipProps(child.props) }]
      : [],
  );
  const [roster, setRoster] = useState<{ order: string[]; removed: string[] }>({
    order: [],
    removed: [],
  });
  const [message, setMessage] = useState('');
  const pendingMove = useRef<KiChipReorderDetail>(null);
  const pendingFocus = useRef<{ next: string | undefined; previous: string | undefined }>(null);
  const targets = useRef(new Map<string, OverlayFocusTarget>());
  useAnnouncement(message || undefined);

  const available = authored.filter(({ id }) => !roster.removed.includes(id));
  const byId = new Map(available.map((entry) => [entry.id, entry]));
  const known = new Set(roster.order);
  const visible = [
    ...roster.order.flatMap((id) => {
      const row = byId.get(id);
      return row ? [row] : [];
    }),
    ...available.filter(({ id }) => !known.has(id)),
  ];

  useLayoutEffect(() => {
    const present = new Set(authored.map(({ id }) => id));
    if (
      roster.removed.some((id) => !present.has(id)) ||
      roster.order.some((id) => !present.has(id))
    ) {
      setRoster({
        removed: roster.removed.filter((id) => present.has(id)),
        order: roster.order.filter((id) => present.has(id)),
      });
    }
    const move = pendingMove.current;
    pendingMove.current = null;
    if (move) options.onKiReorder?.(move);

    const focus = pendingFocus.current;
    pendingFocus.current = null;
    if (focus)
      focusOverlayTarget(
        (focus.next ? targets.current.get(focus.next) : undefined) ??
          options.openerRef?.current ??
          (focus.previous ? targets.current.get(focus.previous) : undefined),
      );
  });

  function remove(index: number, id: string): void {
    const next = rovingFocusIndex(visible, index, 'next', {
      isFocusable: ({ id: item }) => targets.current.has(item),
    });
    const previous = rovingFocusIndex(visible, index, 'previous', {
      isFocusable: ({ id: item }) => targets.current.has(item),
    });
    pendingFocus.current = {
      next: next === null ? undefined : visible[next]?.id,
      previous: previous === null ? undefined : visible[previous]?.id,
    };
    setRoster((current) => ({ ...current, removed: [...current.removed, id] }));
  }

  return (
    <View role={options.type === 'input' ? 'list' : undefined} style={{ direction }}>
      {options.label !== '' && (
        <FieldGroupLabel
          role="group"
          label={options.label}
          hidden={false}
          disabled={false}
          style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}
        />
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-chip-group-gap'] }}>
        {visible.map(({ child, id, chip }, index) => (
          <ChipGroupItemContext.Provider
            key={id}
            value={{
              type: options.type,
              actionRef: (node) => {
                if (node && !chip.disabled) targets.current.set(id, node);
                else targets.current.delete(id);
              },
              removed: () => {
                remove(index, id);
              },
              moveEarlierLabel:
                options.reorderable && index > 0 ? options.moveEarlierLabel : undefined,
              moveLaterLabel:
                options.reorderable && index < visible.length - 1
                  ? options.moveLaterLabel
                  : undefined,
              move(intent, label) {
                if (!options.reorderable || chip.disabled) return;
                const toIndex = adjacentIndex(
                  intent === 'previous' ? 'ArrowLeft' : 'ArrowRight',
                  'ltr',
                  index,
                  visible.length,
                );
                if (toIndex === index) return;
                const order = visible.map((item) => item.id);
                order.splice(index, 1);
                order.splice(toIndex, 0, id);
                pendingMove.current = { value: chip.value, fromIndex: index, toIndex };
                setRoster((current) => ({ ...current, order }));
                setMessage(
                  positionAnnouncement(options.reorderAnnouncement, label, toIndex, order.length),
                );
              },
            }}
          >
            {child}
          </ChipGroupItemContext.Provider>
        ))}
      </View>
    </View>
  );
}
