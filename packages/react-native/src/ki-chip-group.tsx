import { gapPosition } from '#kimen-shared/ki-chip-group-drag';
import { adjacentIndex, positionAnnouncement } from '#kimen-shared/ki-chip-group-keyboard';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { LayoutRectangle } from 'react-native';

import { useAnnouncement } from './activity.js';
import { ChipGroupItemContext } from './chip-group-context.js';
import { ChipGrip } from './chip-grip.js';
import { FieldGroupLabel } from './field-ui.js';
import { resolveKiChipGroupProps } from './generated/ki-chip-group.js';
import type { KiChipGroupProps, KiChipReorderDetail } from './generated/ki-chip-group.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { KiChipProps } from './generated/ki-chip.js';
import { KiChip } from './ki-chip.js';
import { focusOverlayField } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiChipGroupProps, KiChipReorderDetail } from './generated/ki-chip-group.js';

interface Insertion {
  id: string;
  after: boolean;
}

interface Drag {
  id: string;
  frame?: LayoutRectangle;
  point?: { x: number; y: number };
}

export function KiChipGroup(props: KiChipGroupProps): ReactElement {
  const options = resolveKiChipGroupProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-chip-group');
  const localized = useLocalizer('ki-chip-group');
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
  const [picked, setPicked] = useState<{ id: string; label: string }>();
  const [insertion, setInsertion] = useState<Insertion>();
  const drag = useRef<Drag>(null);
  const layout = useRef<OverlayFocusTarget>(null);
  const bounds = useRef(new Map<string, LayoutRectangle>());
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
    for (const id of bounds.current.keys()) {
      if (!byId.has(id)) bounds.current.delete(id);
    }
    if (picked && (!options.reorderable || byId.get(picked.id)?.chip.disabled !== false))
      setPicked(undefined);
    const dragging = drag.current?.id;
    if (dragging && (!options.reorderable || byId.get(dragging)?.chip.disabled !== false))
      cancelDrag();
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
      focusOverlayField(
        (focus.next ? targets.current.get(focus.next) : undefined) ??
          (focus.previous ? targets.current.get(focus.previous) : undefined) ??
          options.openerRef?.current,
      );
  });

  function commitMove(id: string, toIndex: number, label: string): void {
    const fromIndex = visible.findIndex((entry) => entry.id === id);
    const entry = visible[fromIndex];
    if (!options.reorderable || !entry || entry.chip.disabled || fromIndex === toIndex) return;
    const order = visible.map((item) => item.id);
    order.splice(fromIndex, 1);
    order.splice(toIndex, 0, id);
    pendingMove.current = { value: entry.chip.value, fromIndex, toIndex };
    setRoster((current) => ({ ...current, order }));
    setMessage(
      positionAnnouncement(
        localized('reorderAnnouncement', options.reorderAnnouncement),
        label,
        toIndex,
        order.length,
      ),
    );
  }

  function destination(session: Drag, pageX: number, pageY: number): Insertion | undefined {
    const frame = session.frame;
    if (!frame) return;
    const x = pageX - frame.x;
    const y = pageY - frame.y;
    if (x < 0 || y < 0 || x > frame.width || y > frame.height) return;
    const chips = visible.flatMap(({ id }) => {
      const rect = bounds.current.get(id);
      return rect
        ? [
            {
              id,
              left: rect.x,
              right: rect.x + rect.width,
              top: rect.y,
              bottom: rect.y + rect.height,
            },
          ]
        : [];
    });
    const hit = chips.find(
      ({ left, right, top, bottom }) => x >= left && x <= right && y >= top && y <= bottom,
    );
    if (hit) {
      if (hit.id === session.id) return;
      const after =
        visible.findIndex(({ id }) => id === session.id) <
        visible.findIndex(({ id }) => id === hit.id);
      return { id: hit.id, after };
    }
    const gap = gapPosition(chips, x, y, direction === 'rtl');
    const chip = gap && chips[gap.index];
    if (chip && chip.id !== session.id) return { id: chip.id, after: gap.after };
  }

  function startDrag(id: string): void {
    setPicked(undefined);
    setInsertion(undefined);
    const session: Drag = { id };
    drag.current = session;
    layout.current?.measureInWindow((x, y, width, height) => {
      if (drag.current !== session) return;
      session.frame = { x, y, width, height };
      if (session.point) setInsertion(destination(session, session.point.x, session.point.y));
    });
  }

  function cancelDrag(): void {
    drag.current = null;
    setInsertion(undefined);
  }

  function updateDrag(x: number, y: number): void {
    const session = drag.current;
    if (!session) return;
    session.point = { x, y };
    const next = destination(session, x, y);
    setInsertion((previous) =>
      previous?.id === next?.id && previous?.after === next?.after ? previous : next,
    );
  }

  function drop(x: number, y: number, label: string): void {
    const session = drag.current;
    cancelDrag();
    if (!session) return;
    const target = destination(session, x, y);
    if (!target) return;
    const from = visible.findIndex(({ id }) => id === session.id);
    const edge = visible.findIndex(({ id }) => id === target.id) + Number(target.after);
    commitMove(session.id, edge - Number(from < edge), label);
  }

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
    <View
      testID={options.testID}
      role={options.type === 'input' ? 'list' : undefined}
      style={{ direction }}
    >
      {options.label !== '' && (
        <FieldGroupLabel
          role="group"
          label={options.label}
          hidden={false}
          disabled={false}
          style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}
        />
      )}
      <View
        ref={layout}
        collapsable={false}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-chip-group-gap'] }}
      >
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
                options.reorderable && index > 0
                  ? localized('moveEarlierLabel', options.moveEarlierLabel)
                  : undefined,
              moveLaterLabel:
                options.reorderable && index < visible.length - 1
                  ? localized('moveLaterLabel', options.moveLaterLabel)
                  : undefined,
              move(intent, label) {
                const toIndex = adjacentIndex(
                  intent === 'previous' ? 'ArrowLeft' : 'ArrowRight',
                  'ltr',
                  index,
                  visible.length,
                );
                setPicked(undefined);
                commitMove(id, toIndex, label);
              },
              Grip:
                options.reorderable && visible.length > 1 && !chip.disabled ? ChipGrip : undefined,
              reorder:
                options.reorderable && visible.length > 1 && !chip.disabled
                  ? {
                      picked: picked?.id === id,
                      start: () => {
                        startDrag(id);
                      },
                      update: updateDrag,
                      drop,
                      cancel: cancelDrag,
                      pick(label) {
                        setPicked(picked ? undefined : { id, label });
                        if (picked) commitMove(picked.id, index, picked.label);
                      },
                    }
                  : undefined,
            }}
          >
            <View
              style={{ flexShrink: 1 }}
              onLayout={
                options.reorderable
                  ? ({ nativeEvent }) => {
                      bounds.current.set(id, nativeEvent.layout);
                    }
                  : undefined
              }
            >
              {child}
              {insertion?.id === id && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: tokens['ki-layout-spacing-zero'],
                    bottom: tokens['ki-layout-spacing-zero'],
                    ...(insertion.after
                      ? {
                          end: -tokens['ki-chip-group-gap'] / 2,
                          borderEndWidth: tokens['ki-chip-group-insertion-thickness'],
                          borderEndColor: tokens['ki-chip-group-insertion-color'],
                        }
                      : {
                          start: -tokens['ki-chip-group-gap'] / 2,
                          borderStartWidth: tokens['ki-chip-group-insertion-thickness'],
                          borderStartColor: tokens['ki-chip-group-insertion-color'],
                        }),
                  }}
                />
              )}
            </View>
          </ChipGroupItemContext.Provider>
        ))}
      </View>
    </View>
  );
}
