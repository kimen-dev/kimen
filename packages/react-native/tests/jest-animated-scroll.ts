import { afterEach, beforeEach, jest } from '@jest/globals';
import { Animated } from 'react-native';

const bindEvent = Animated.event;
let scrollBinding: jest.SpiedFunction<typeof Animated.event>;
beforeEach(() => {
  scrollBinding = jest
    .spyOn(Animated, 'event')
    .mockImplementation((mapping, config) =>
      bindEvent(mapping, { ...config, useNativeDriver: false }),
    );
});

afterEach(() => {
  scrollBinding.mockRestore();
});
