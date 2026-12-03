// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import type { ImageURISource } from 'react-native';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiImage } from '@kimen/react-native/ki-image';
import { tokens } from '@kimen/react-native/theme/onmars/ki-image';
import { first, hosts, renderThemed, styles } from './support.js';

it('S4 hands enlargement of the loaded safe source to the host exactly once', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const src = 'https://example.test/map.png';
  const onEnlarge = jest.fn();
  await renderThemed(<KiImage src={src} alt="Campus map" ratio="16:9" onEnlarge={onEnlarge} />, {
    groups: [tokens],
  });
  const frame = () => first(hosts('View').filter((node) => styles(node).aspectRatio !== undefined));
  expect(styles(frame())).toMatchObject({ aspectRatio: 16 / 9, minHeight: 44, minWidth: 44 });
  expect(screen.queryByRole('button')).toBeNull();
  await fireEvent(
    first(
      screen.container.queryAll(
        ({ props }) => (props.source as ImageURISource | undefined)?.uri === src,
      ),
    ),
    'load',
    { nativeEvent: { source: { width: 200, height: 100 } } },
  );
  const button = screen.getByRole('button', { name: 'Open image: Campus map' });
  expect(styles(frame())).toMatchObject({ aspectRatio: 16 / 9, minHeight: 44, minWidth: 44 });
  expect(styles(button).minWidth).toBeGreaterThanOrEqual(44);
  await fireEvent(button, 'pressIn');
  await fireEvent(button, 'focus');
  const rings = hosts('View').filter(
    (node) => node.props.pointerEvents === 'none' && styles(node).borderWidth !== undefined,
  );
  expect(rings).toHaveLength(4);
  expect(new Set(rings.map((node) => styles(node).borderColor)).size).toBe(3);
  await fireEvent(button, 'pressOut');
  await fireEvent(button, 'accessibilityTap');
  expect(onEnlarge.mock.calls).toEqual([[src, expect.any(Function)]]);
});

it('S4 restores the current image invoker through the native accessibility API', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const src = 'https://example.test/map.png';
  const restore = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  const prototype = (View as unknown as { prototype: object }).prototype;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  Object.defineProperty(prototype, 'canonical', { configurable: true, value: { nativeTag: 481 } });
  try {
    const onEnlarge = jest.fn<(source: string, returnFocus: () => void) => void>();
    const view = await renderThemed(<KiImage src={src} alt="Campus map" onEnlarge={onEnlarge} />, {
      groups: [tokens],
    });
    await fireEvent(
      first(
        screen.container.queryAll(
          ({ props }) => (props.source as ImageURISource | undefined)?.uri === src,
        ),
      ),
      'load',
      { nativeEvent: { source: { width: 200, height: 100 } } },
    );
    const button = screen.getByRole('button', { name: 'Open image: Campus map' });
    await fireEvent(button, 'accessibilityTap');
    const [, stale] = first(onEnlarge.mock.calls);
    await fireEvent(button, 'accessibilityTap');
    const [, returnFocus] = first(onEnlarge.mock.calls.slice(1));
    expect(returnFocus).toEqual(expect.any(Function));
    stale();
    expect(restore).not.toHaveBeenCalled();
    returnFocus();
    returnFocus();
    expect(restore.mock.calls).toEqual([[481]]);
    await fireEvent(button, 'accessibilityTap');
    const [, unused] = first(onEnlarge.mock.calls.slice(2));
    await view.unmount();
    unused();
    expect(restore.mock.calls).toEqual([[481]]);
  } finally {
    if (previous) Object.defineProperty(prototype, 'canonical', previous);
    else Reflect.deleteProperty(prototype, 'canonical');
  }
});
