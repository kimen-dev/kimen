import { expect, it, jest } from '@jest/globals';
import { act } from '@testing-library/react-native';
import { Animated } from 'react-native';
import type * as ReactNative from 'react-native';

jest.mock('react-native', () => {
  const native = jest.requireActual<typeof ReactNative>('react-native');
  // Exercise the real animation implementation even when the preset chooses
  // the synchronous AnimatedMock facade.
  const { default: animation } = jest.requireActual<{
    default: typeof ReactNative.Animated;
  }>('react-native/Libraries/Animated/AnimatedImplementation');
  Object.assign(native.Animated, {
    timing: (...args: Parameters<typeof animation.timing>) => {
      if (args[1].useNativeDriver) throw new Error('The renderer cannot attach to a native view');
      return animation.timing(...args);
    },
  });
  return native;
});

it('finishes an animation that requests the native driver on the Jest clock', async () => {
  jest.useFakeTimers();
  try {
    const finished = jest.fn();
    const timing = Animated.timing(new Animated.Value(0), {
      toValue: 1,
      duration: 16,
      useNativeDriver: true,
    });
    await act(async () => {
      timing.start(finished);
      await jest.advanceTimersByTimeAsync(32);
    });
    expect(finished).toHaveBeenCalledWith({ finished: true });
  } finally {
    jest.useRealTimers();
  }
});
