import { jest } from '@jest/globals';
import { Animated } from 'react-native';

export function mockAnimationLoops(): void {
  jest.spyOn(Animated, 'loop').mockImplementation((animation) => ({
    ...animation,
    start: jest.fn(),
    stop: jest.fn(),
    reset: jest.fn(),
  }));
}
