// @native:ki-menu
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-menu';
import { compositeTests } from './composite-support.js';
import { action, modal, spoken } from './overlay-support.js';

import { act } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Platform, Pressable } from 'react-native';

const { renderOverlay } = compositeTests([menuBase, menuMd]);

it('S1 S7 delivers touch and queued accessibility activation only once while a command closes the menu', async () => {
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  const timing = jest
    .spyOn(Animated, 'timing')
    .mockReturnValue({ start, stop: jest.fn(), reset: jest.fn() });
  const click = jest.fn();
  const select = jest.fn();
  await renderOverlay(
    <KiMenu open onKiSelect={select}>
      <KiMenuItem value="archive" onClick={click}>
        Archive
      </KiMenuItem>
    </KiMenu>,
    { motion: true },
  );
  const row = screen.getByRole('menuitem', { name: 'Archive' });
  const queued = row.props.onAccessibilityTap as () => void;

  await fireEvent.press(row);
  await act(queued);

  expect(click).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ value: 'archive' });
  expect(timing).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ toValue: 0 }),
  );
  expect(modal().props.visible).toBe(true);
  expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBeNull();
});

it('S8 returns screen-reader focus to the mounted opener after platform dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const tag = 483;
  await renderOverlay(
    <KiMenu
      anchor={
        <Pressable
          ref={(node) => {
            if (node) Object.defineProperty(node, 'canonical', { value: { nativeTag: tag } });
          }}
          accessibilityRole="button"
          accessibilityLabel="Files"
        />
      }
    >
      <KiMenuItem>Open</KiMenuItem>
    </KiMenu>,
  );
  await fireEvent.press(action('Files'));
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(focus).toHaveBeenLastCalledWith(tag);
});

it('S11 ignores a queued filter edit after Close while the menu fades', async () => {
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  const timing = jest.spyOn(Animated, 'timing').mockReturnValue({
    start,
    stop: jest.fn(),
    reset: jest.fn(),
  });
  const announce = spoken();
  await renderOverlay(
    <KiMenu open filterLabel="Filter actions">
      <KiMenuItem>Archive</KiMenuItem>
    </KiMenu>,
    { motion: true },
  );
  const editor = screen.getByLabelText('Filter actions');
  const queued = editor.props.onChangeText as (text: string) => void;

  await fireEvent.changeText(editor, 'Arch');
  expect(announce).toHaveBeenCalledTimes(1);
  announce.mockClear();
  const dismiss = action('Close').props.onAccessibilityTap as () => void;
  await act(() => {
    dismiss();
    queued('Missing');
  });
  await act(() => {
    queued('Still missing');
  });

  expect(modal().props.visible).toBe(true);
  expect(timing).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ toValue: 0 }),
  );
  expect(announce).not.toHaveBeenCalled();
  const closingEditor = screen.getByLabelText('Filter actions', { includeHiddenElements: true });
  expect(closingEditor.props.value).toBe('');
});
