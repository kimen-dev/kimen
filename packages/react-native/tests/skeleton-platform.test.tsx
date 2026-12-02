// @spec:278-react-native-display-primitives
import { expect, it, jest } from '@jest/globals';
import { act } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
import { KiSkeleton } from '@kimen/react-native/ki-skeleton';
import { tokens } from '@kimen/react-native/theme/onmars/ki-skeleton';
import { first, hosts, renderThemed, styles } from './support.js';

it('S4 stops an active shimmer when the device enables reduced motion', async () => {
  const add = jest.spyOn(AccessibilityInfo, 'addEventListener');
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const start = jest.fn();
  const stop = jest.fn();
  jest.mocked(Animated.loop).mockReturnValue({ start, stop, reset: jest.fn() });
  await renderThemed(<KiSkeleton shape="rect" blockSize="96px" />, { groups: [tokens] });
  expect(start).toHaveBeenCalledTimes(1);
  const listener = first(add.mock.calls.filter(([name]) => name === 'reduceMotionChanged'))[1];
  await act(() => {
    listener(true);
  });
  expect(stop).toHaveBeenCalledTimes(1);
  expect(hosts('View').some((node) => styles(node).height === 96)).toBe(true);
  expect(hosts('View').some((node) => styles(node).transform !== undefined)).toBe(false);
});
