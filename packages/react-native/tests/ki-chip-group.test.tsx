// @native:ki-chip-group
// @spec:075-ki-chip

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, TextInput, View } from 'react-native';
import type { ComponentRef } from 'react';
import { useRef } from 'react';
import { KiChip } from '@kimen/react-native/ki-chip';
import { KiChipGroup } from '@kimen/react-native/ki-chip-group';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { renderThemed } from './support.js';

it('S6 S8 S17 exposes a named group and moves a chip once through its native action', async () => {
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

it('S2 S5 requests screen-reader focus after each removal without generic hardware focus', async () => {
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
