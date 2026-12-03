// @native:ki-carousel
// @spec:123-ki-carousel

import { KiCarousel } from '@kimen/react-native/ki-carousel';
import type { KiCarouselProps } from '@kimen/react-native/ki-carousel';
import { createRef } from 'react';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';

import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { tokens as slide } from '@kimen/react-native/theme/onmars/ki-carousel-item';

import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, ScrollView } from 'react-native';
import { renderNavigation } from './navigation-support.js';
import { layout } from './overlay-support.js';

afterEach(() => {
  jest.useRealTimers();
});
it('S4 keeps a manual request for the automatic destination when a reader starts', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  jest.useFakeTimers();
  const controller =
    createRef<
      NonNullable<KiCarouselProps['carouselRef']> extends React.Ref<infer Value> ? Value : never
    >();
  const listener = jest.spyOn(AccessibilityInfo, 'addEventListener').mockClear();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockClear();
  const change = jest.fn();
  await renderNavigation(
    <KiCarousel
      label="Highlights"
      autoplay={5000}
      loop
      carouselRef={controller}
      onKiSlideChange={change}
    >
      <KiCarouselItem>One</KiCarouselItem>
      <KiCarouselItem>Two</KiCarouselItem>
    </KiCarousel>,
    [carousel, slide],
    { tokens: { 'ki-carousel-gap': 0 } },
  );
  const viewport = screen.getByTestId('kimen-carousel-viewport');
  await fireEvent(viewport, 'layout', layout(320, 260));
  scrollTo.mockClear();
  await act(() => {
    jest.advanceTimersByTime(5000);
  });
  const move = { x: 320, y: 0, animated: true };
  expect(scrollTo).toHaveBeenLastCalledWith(move);
  await act(async () => {
    await controller.current?.goTo(2);
  });
  expect(change).not.toHaveBeenCalled();
  const reader = listener.mock.calls.find(([event]) => event === 'screenReaderChanged')?.[1];
  expect(reader).toBeDefined();
  await act(() => reader?.(true));
  expect(change).not.toHaveBeenCalled();
  await fireEvent(viewport, 'momentumScrollEnd', {
    nativeEvent: {
      contentOffset: { x: 320, y: 0 },
      contentSize: { width: 640, height: 260 },
      layoutMeasurement: { width: 320, height: 260 },
    },
  });
  expect(change).toHaveBeenCalledWith({ index: 2 });
  expect(change).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('2 of 2')).toBeOnTheScreen();
  expect(scrollTo.mock.calls).toEqual([[move]]);
});
