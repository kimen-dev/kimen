import { fireEvent } from '@testing-library/react-native';
import type { screen } from '@testing-library/react-native';

import { controlPaint } from './support.js';
import { expect } from '@jest/globals';

/** Replay Android View's focused key path at the React Native renderer boundary. */
export async function activateWithAndroidKeyboard(
  target: ReturnType<typeof screen.getByRole>,
  code: 'Enter' | 'Space',
  activeBackground: string,
): Promise<void> {
  const rest = controlPaint(target).backgroundColor;
  const event = { nativeEvent: { code, key: code === 'Space' ? ' ' : 'Enter' } };
  await fireEvent(target, 'focus');
  await fireEvent(target, 'keyDown', { nativeEvent: { code: 'KeyA', key: 'a' } });
  expect(controlPaint(target).backgroundColor).toBe(rest);
  await fireEvent(target, 'keyDown', event);
  expect(controlPaint(target).backgroundColor).toBe(activeBackground);
  await fireEvent(target, 'keyUp', event);
  expect(controlPaint(target).backgroundColor).toBe(rest);

  // Android View converts Space/Enter release on a focused clickable view into
  // a click. ReactViewManager sends that click to Pressability without a pointer type.
  await fireEvent(target, 'click', { currentTarget: target, target, nativeEvent: {} });
}
