import { afterEach, beforeEach, jest } from '@jest/globals';
import { Animated } from 'react-native';
import { mockAnimationLoops } from '../../../packages/react-native/tests/animation-support';

const { setAnimationTimeProvider } = jest.requireActual<{
  setAnimationTimeProvider: (clock: (() => number) | null) => void;
}>('react-native/Libraries/Animated/AnimationTimingUtils');

beforeEach(() => {
  mockAnimationLoops();
  setAnimationTimeProvider(() => jest.now());
  const timing = Animated.timing;
  // The Jest renderer has no native view tag. Keep the timing and completion
  // callbacks on its JavaScript clock regardless of React Native's driver choice.
  jest
    .spyOn(Animated, 'timing')
    .mockImplementation((value, options) => timing(value, { ...options, useNativeDriver: false }));
});

afterEach(() => setAnimationTimeProvider(null));
