// @native:ki-carousel
// @spec:123-ki-carousel
// @spec:285-react-native-navigation-composites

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
import { action, layout } from './overlay-support.js';

afterEach(() => {
  jest.useRealTimers();
});

it('S3 cancels a queued carousel timer when the screen reader becomes active', async () => {
  jest.useFakeTimers();
  const listener = jest.spyOn(AccessibilityInfo, 'addEventListener').mockClear();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const change = jest.fn();
  await renderNavigation(
    <KiCarousel label="Highlights" autoplay={1} loop onKiSlideChange={change}>
      <KiCarouselItem>One</KiCarouselItem>
      <KiCarouselItem>Two</KiCarouselItem>
      <KiCarouselItem>Three</KiCarouselItem>
    </KiCarousel>,
    [carousel, slide],
  );
  await act(() => {
    jest.advanceTimersByTime(4999);
  });
  const changeReader = listener.mock.calls.find(([event]) => event === 'screenReaderChanged')?.[1];
  await act(() => changeReader?.(true));
  await act(() => {
    jest.advanceTimersByTime(12000);
  });
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByLabelText('1 of 3')).toBeOnTheScreen();
  await fireEvent.press(action('Next slide'));
  expect(change).toHaveBeenCalledWith({ index: 2 });
});

it.each(['ios', 'android'] as const)(
  'S3 returns to the committed slide when a reader starts during an automatic move on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    jest.useFakeTimers();
    const listener = jest.spyOn(AccessibilityInfo, 'addEventListener').mockClear();
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockClear();
    const change = jest.fn();
    await renderNavigation(
      <KiCarousel label="Highlights" autoplay={5000} loop onKiSlideChange={change}>
        <KiCarouselItem>One</KiCarouselItem>
        <KiCarouselItem>Two</KiCarouselItem>
      </KiCarousel>,
      [carousel, slide],
      { tokens: { 'ki-carousel-gap': 0 } },
    );
    const viewport = screen.getByTestId('kimen-carousel-viewport');
    const arrived = {
      nativeEvent: {
        contentOffset: { x: 320, y: 0 },
        contentSize: { width: 640, height: 260 },
        layoutMeasurement: { width: 320, height: 260 },
      },
    };
    await fireEvent(viewport, 'layout', layout(320, 260));
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 320, y: 0, animated: true });
    const reader = listener.mock.calls.find(([event]) => event === 'screenReaderChanged')?.[1];
    expect(reader).toBeDefined();
    await act(() => reader?.(true));
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, y: 0, animated: false });

    const finish = platform === 'android' ? 'scroll' : 'momentumScrollEnd';
    await fireEvent(viewport, finish, arrived);
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByLabelText('1 of 2')).toBeOnTheScreen();
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, y: 0, animated: false });

    await fireEvent.press(action('Next slide'));
    await fireEvent(viewport, finish, arrived);
    expect(screen.getByLabelText('2 of 2')).toBeOnTheScreen();
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith({ index: 2 });
  },
);

it('S3 S4 keeps a manual request for the automatic destination when a reader starts', async () => {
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
