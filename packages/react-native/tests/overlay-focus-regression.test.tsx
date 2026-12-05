import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { AccessibilityInfo, Platform, Pressable, View } from 'react-native';

import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiPopover } from '@kimen/react-native/ki-popover';
import { tokens as dialogMaterial } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as popoverMaterial } from '@kimen/react-native/theme/material3/ki-popover';
import { tokens as dialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { action, first, hosts, modal, overlayTests } from './overlay-support.js';

const { renderOverlay } = overlayTests([dialog, dialogMaterial], [popover, popoverMaterial]);

it('finding 3 keeps screen-reader entry on the dialog heading and restores both focus channels to its opener', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const openerTag = 481;
  const prototype = (View as unknown as { prototype: object }).prototype;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  const imperative = jest
    .spyOn((View as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  Object.defineProperty(prototype, 'canonical', { configurable: true, value: { nativeTag: 480 } });
  function Host() {
    const opener = useRef<ComponentRef<typeof View>>(null);
    const [open, setOpen] = useState(false);
    return (
      <>
        <Pressable
          ref={opener}
          accessibilityRole="button"
          accessibilityLabel="Edit"
          onPress={() => {
            if (opener.current)
              Object.defineProperty(opener.current, 'canonical', {
                value: { nativeTag: openerTag },
              });
            setOpen(true);
          }}
        />
        <KiDialog open={open} heading="Edit draft" openerRef={opener} />
      </>
    );
  }
  try {
    await renderOverlay(<Host />);
    await fireEvent.press(action('Edit'));
    await fireEvent(modal(), 'show');
    expect(focus).toHaveBeenCalledWith(480);
    expect(imperative).not.toHaveBeenCalled();
    await fireEvent(modal(), 'requestClose');
    await act(() => jest.advanceTimersByTimeAsync(17));
    expect(focus).toHaveBeenLastCalledWith(openerTag);
    expect(imperative).toHaveBeenCalledTimes(1);
    expect(imperative.mock.instances[0]).toMatchObject({ props: { accessibilityLabel: 'Edit' } });
    expect(screen.queryByText('Edit draft')).toBeNull();
  } finally {
    if (previous) Object.defineProperty(prototype, 'canonical', previous);
    else Reflect.deleteProperty(prototype, 'canonical');
  }
});

it('finding 3 restores a popover’s owned trigger on dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const openerTag = 482;
  await renderOverlay(
    <KiPopover
      for={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters"
          ref={(node) => {
            if (node) Object.defineProperty(node, 'canonical', { value: { nativeTag: openerTag } });
          }}
        />
      }
    >
      Filter options
    </KiPopover>,
  );
  await fireEvent.press(action('Filters'));
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(focus).toHaveBeenCalledWith(openerTag);
});

it('S6 S7 keeps the Android dialog heading as a screen-reader entry without a hardware focus stop', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  try {
    await renderOverlay(<KiDialog heading="Archive report?" open />);
    const heading = first(
      hosts('View').filter(({ props }) => props.accessibilityRole === 'header'),
    );
    expect(heading.props).toMatchObject({
      accessibilityLabel: 'Archive report?',
      importantForAccessibility: 'yes',
      accessible: false,
      focusable: false,
    });
    expect(action('Close').props.focusable).toBe(true);
  } finally {
    platform.restore();
  }
});
