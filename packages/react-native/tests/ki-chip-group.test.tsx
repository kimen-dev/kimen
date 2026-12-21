// @native:ki-chip-group
// @spec:075-ki-chip
// @spec:281-react-native-form-composites

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, PanResponder, TextInput, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import type { ComponentRef } from 'react';
import { useRef } from 'react';
import { KiChip } from '@kimen/react-native/ki-chip';
import { KiChipGroup } from '@kimen/react-native/ki-chip-group';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { hosts, renderThemed, state, styles } from './support.js';
import { measureFrames } from './overlay-support.js';

const regions = ['Priority', 'Due date', 'Owner'];
const grip = (name: string) => screen.getByRole('button', { name: `Move ${name}` });
const order = () => screen.getAllByRole('button').map((button) => button.props.accessibilityLabel);

function chips(onKiReorder: (detail: unknown) => void) {
  return (
    <KiChipGroup reorderable onKiReorder={onKiReorder} type="input">
      {regions.map((name) => (
        <KiChip key={name} value={name}>
          {name}
        </KiChip>
      ))}
    </KiChipGroup>
  );
}

it('[281 S12] [075 S12] [075 S17] taps a grip to pick and another to place, then uses the same accessibility commit', async () => {
  const reorder = jest.fn();
  await renderThemed(chips(reorder), { groups: [chip, group] });
  await fireEvent.press(grip('Owner'));
  expect(state(grip('Owner')).selected).toBe(true);
  expect(reorder).not.toHaveBeenCalled();
  await fireEvent.press(grip('Priority'));
  expect(order()).toEqual(['Move Owner', 'Move Priority', 'Move Due date']);
  expect(reorder.mock.calls).toEqual([[{ value: 'Owner', fromIndex: 2, toIndex: 0 }]]);
  await fireEvent(grip('Owner'), 'accessibilityAction', { nativeEvent: { actionName: 'next' } });
  expect(screen.getAllByRole('button')[1]).toBe(grip('Owner'));
  expect(reorder.mock.calls.at(-1)).toEqual([{ value: 'Owner', fromIndex: 0, toIndex: 1 }]);
});

async function expectMeasuredDrop(source: string, x: number, toIndex: number) {
  // RN owns the native touch history. Deliver coordinates to the registered responder handlers.
  const create = PanResponder.create.bind(PanResponder);
  jest.spyOn(PanResponder, 'create').mockImplementation((config) => {
    const responder = create(config);
    const gesture = ({ nativeEvent }: GestureResponderEvent) => ({
      stateID: 1,
      moveX: nativeEvent.pageX,
      moveY: nativeEvent.pageY,
      x0: 0,
      y0: 0,
      dx: 60,
      dy: 0,
      vx: 0,
      vy: 0,
      numberActiveTouches: 1,
    });
    return {
      ...responder,
      panHandlers: {
        ...responder.panHandlers,
        onResponderGrant: (event) => {
          config.onPanResponderGrant?.(event, gesture(event));
          return true;
        },
        onResponderMove: (event) => config.onPanResponderMove?.(event, gesture(event)),
        onResponderRelease: (event) => config.onPanResponderRelease?.(event, gesture(event)),
      },
    };
  });
  measureFrames([120, 25, 300, 45]);
  const reorder = jest.fn();
  await renderThemed(chips(reorder), { groups: [chip, group], scheme: 'light' });
  const measuredChips = hosts('View').filter((node) => typeof node.props.onLayout === 'function');
  for (const [index, node] of measuredChips.entries()) {
    await fireEvent.layout(node, { x: index * 90, y: 0, width: 75, height: 44 });
  }
  const handle = grip(source);
  const event = { nativeEvent: { pageX: x, pageY: 41 } };
  const handlers = handle.parent?.props as
    | Partial<
        Record<
          'onResponderGrant' | 'onResponderMove' | 'onResponderRelease',
          (event: unknown) => void
        >
      >
    | undefined;
  expect(handlers?.onResponderMove).toEqual(expect.any(Function));
  await act(() => {
    handlers?.onResponderGrant?.(event);
    handlers?.onResponderMove?.(event);
  });
  const color = group.select({})['ki-chip-group-insertion-color'];
  const markers = () =>
    hosts('View').filter(
      (node) => styles(node).borderStartColor === color || styles(node).borderEndColor === color,
    );
  expect(markers()).toHaveLength(1);
  expect(reorder).not.toHaveBeenCalled();
  await act(() => {
    handlers?.onResponderRelease?.(event);
  });
  expect(markers()).toHaveLength(0);
  expect(order()[toIndex]).toBe(`Move ${source}`);
  expect(reorder.mock.calls).toEqual([
    [{ value: source, fromIndex: regions.indexOf(source), toIndex }],
  ]);
}

it('[075 S7] drags a measured chip onto another chip', async () => {
  await expectMeasuredDrop('Owner', 135, 0);
});

it('[075 S14] [075 S16] inserts at a gap and clears the marker on release', async () => {
  await expectMeasuredDrop('Owner', 201, 1);
});

it('[075 S15] appends a measured chip in the trailing space', async () => {
  await expectMeasuredDrop('Priority', 400, 2);
});

it('[075 S6] [075 S8] [075 S17] [281 S1] exposes a named group and moves a chip once through its native action', async () => {
  const reorder = jest.fn();
  await renderThemed(
    <KiChipGroup label="Regions" type="input" reorderable onKiReorder={reorder}>
      <KiChip key="eu" value="eu" removable>
        Europe
      </KiChip>
      <KiChip key="am" value="am" removable>
        Americas
      </KiChip>
    </KiChipGroup>,
    { groups: [chip, group] },
  );
  expect(screen.getByRole('group', { name: 'Regions' })).toBeTruthy();
  const move = screen.getByRole('button', { name: 'Move Europe' });
  expect(move.props.accessibilityHint).toBe(
    'Drag this grip, or activate this grip and then another to move the chip.',
  );
  expect(move.props.accessibilityActions).toEqual([{ name: 'next', label: 'Move later' }]);
  await fireEvent(move, 'accessibilityAction', { nativeEvent: { actionName: 'next' } });
  expect(reorder).toHaveBeenCalledTimes(1);
  expect(reorder).toHaveBeenCalledWith({ value: 'eu', fromIndex: 0, toIndex: 1 });
  expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual([
    'Move Americas',
    'Remove Americas',
    'Move Europe',
    'Remove Europe',
  ]);
});

it('[075 S2] [075 S5] requests screen-reader focus after each removal without generic hardware focus', async () => {
  const hardware = jest.spyOn(
    (View as unknown as { prototype: { focus: () => void } }).prototype,
    'focus',
  );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  function Example() {
    const field = useRef<ComponentRef<typeof View>>(null);
    return (
      <>
        <View
          ref={(target) => {
            if (target) Object.defineProperty(target, 'canonical', { value: { nativeTag: 482 } });
            field.current = target;
          }}
        >
          <TextInput accessibilityLabel="Regions" />
        </View>
        <KiChipGroup type="input" openerRef={field}>
          <KiChip key="eu" value="eu" removable>
            Europe
          </KiChip>
          <KiChip key="am" value="am" removable>
            Americas
          </KiChip>
        </KiChipGroup>
      </>
    );
  }
  const prototype = (View as unknown as { prototype: object }).prototype;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  Object.defineProperty(prototype, 'canonical', { configurable: true, value: { nativeTag: 481 } });
  try {
    await renderThemed(<Example />, { groups: [chip, group] });
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Europe' }));
    expect(screen.queryByText('Europe')).toBeNull();
    expect(focus).toHaveBeenLastCalledWith(481);
    expect(hardware).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Americas' }));
    expect(screen.queryByText('Americas')).toBeNull();
    expect(focus).toHaveBeenLastCalledWith(482);
    expect(hardware).not.toHaveBeenCalled();
  } finally {
    if (previous) Object.defineProperty(prototype, 'canonical', previous);
    else Reflect.deleteProperty(prototype, 'canonical');
  }
});

it('[075 S8] paints the group’s visible label with semantic theme ink', async () => {
  await renderThemed(
    <KiChipGroup label="Regions" type="filter">
      <KiChip>Europe</KiChip>
    </KiChipGroup>,
    {
      groups: [chip, group],
      scheme: 'dark',
      tokens: { 'ki-text-high-em': '#cceeff' },
    },
  );
  expect(screen.getByText('Regions')).toHaveStyle({ color: '#cceeff' });
});

it('[075 S7] [281 S12] paints and presses the reorder grip within the input chip surface', async () => {
  await renderThemed(chips(jest.fn()), { groups: [chip, group] });
  const handle = grip('Priority');
  const pill = handle.parent?.parent;
  const paint = pill?.children.find(
    (child) => typeof child !== 'string' && styles(child).backgroundColor === '#f3f0eb',
  );
  if (!paint || typeof paint === 'string') throw new Error('Missing chip paint around grip');
  expect(styles(handle)).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(handle, 'pressIn');
  expect(styles(paint).transform).toEqual([{ scale: 0.98 }]);
  await fireEvent(handle, 'pressOut');
  expect(styles(paint).transform).toBeUndefined();
});
