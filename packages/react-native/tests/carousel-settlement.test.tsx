// @native:ki-carousel
// @native:ki-carousel-item
// @spec:123-ki-carousel
import { KiCarousel } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';
import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-carousel-item';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform, ScrollView } from 'react-native';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { createRef } from 'react';
import type { KiCarouselProps } from '@kimen/react-native/ki-carousel';
import { announce } from './support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action, layout } from './overlay-support.js';
const groups = [carousel, item];
const slides = ['Alpha', 'Bravo', 'Charlie'].map((title) => (
  <KiCarouselItem key={title}>{title}</KiCarouselItem>
));
const viewport = () => screen.getByTestId('kimen-carousel-viewport');

const options = { tokens: { 'ki-carousel-gap': 0 } } as const;
const scroll = {
  nativeEvent: {
    contentOffset: { x: 320, y: 0 },
    contentSize: { width: 960, height: 260 },
    layoutMeasurement: { width: 320, height: 260 },
  },
};

it('S3 S7 settles an iOS drag without momentum and ignores a duplicate end event', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const change = jest.fn();
  const spoken = announce();
  await renderNavigation(
    <KiCarousel label="Highlights" onKiSlideChange={change}>
      {slides}
    </KiCarousel>,
    groups,
    options,
  );
  await fireEvent(viewport(), 'layout', layout(320, 260));
  await fireEvent(viewport(), 'scrollBeginDrag');
  await fireEvent(viewport(), 'scrollEndDrag', {
    nativeEvent: {
      ...scroll.nativeEvent,
      targetContentOffset: { x: 320, y: 0 },
      velocity: { x: 0, y: 0 },
    },
  });
  expect(screen.getByLabelText('Slide position, 2 of 3')).toBeOnTheScreen();
  expect(change).toHaveBeenCalledWith({ index: 2 });
  await fireEvent(viewport(), 'momentumScrollEnd', scroll);
  expect(change).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledTimes(1);
});

it('S1 S7 S19 publishes visible slides and feedback only when animated Next settles', async () => {
  const change = jest.fn();
  const spoken = announce();
  await renderNavigation(
    <KiCarousel label="Highlights" onKiSlideChange={change}>
      {slides}
    </KiCarousel>,
    groups,
    options,
  );
  await fireEvent(viewport(), 'layout', layout(320, 260));
  await fireEvent.press(action('Next slide'));
  expect(change).not.toHaveBeenCalled();
  expect(spoken).not.toHaveBeenCalled();
  expect(screen.getByLabelText('1 of 3')).toBeOnTheScreen();
  expect(screen.queryByLabelText('2 of 3')).toBeNull();
  await fireEvent(viewport(), 'momentumScrollEnd', scroll);
  expect(change).toHaveBeenCalledWith({ index: 2 });
  expect(spoken).toHaveBeenCalledWith('2 of 3', { queue: true });
  expect(screen.getByLabelText('2 of 3')).toBeOnTheScreen();
  expect(screen.queryByLabelText('1 of 3')).toBeNull();
});

it('S4 settles an Android controller move at its measured offset and ignores earlier scroll updates', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const controller =
    createRef<
      NonNullable<KiCarouselProps['carouselRef']> extends React.Ref<infer Value> ? Value : never
    >();
  const change = jest.fn();
  await renderNavigation(
    <KiCarousel label="Highlights" carouselRef={controller} onKiSlideChange={change}>
      {slides}
    </KiCarousel>,
    groups,
    options,
  );
  await fireEvent(viewport(), 'layout', layout(320, 260));
  await act(async () => {
    await controller.current?.goTo(3);
  });
  await fireEvent.scroll(viewport(), scroll);
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByLabelText('1 of 3')).toBeOnTheScreen();
  const finalOffset = { nativeEvent: { ...scroll.nativeEvent, contentOffset: { x: 640, y: 0 } } };
  await fireEvent.scroll(viewport(), finalOffset);
  await fireEvent(viewport(), 'momentumScrollEnd', finalOffset);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenLastCalledWith({ index: 3 });
  expect(screen.getByLabelText('3 of 3')).toBeOnTheScreen();
});

it('S4 S15 honors the last controller request in one reduced-motion batch', async () => {
  const controller =
    createRef<
      NonNullable<KiCarouselProps['carouselRef']> extends React.Ref<infer Value> ? Value : never
    >();
  const change = jest.fn();
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo');
  await renderNavigation(
    <KiCarousel label="Highlights" carouselRef={controller} onKiSlideChange={change}>
      {slides}
    </KiCarousel>,
    groups,
    { ...options, theme: (settings) => selectNativeTheme({ ...settings, reducedMotion: true }) },
  );
  await fireEvent(viewport(), 'layout', layout(320, 260));
  scrollTo.mockClear();
  await act(async () => {
    await Promise.all([controller.current?.goTo(2), controller.current?.goTo(1)]);
  });
  expect(screen.getByLabelText('1 of 3')).toBeOnTheScreen();
  expect(change).not.toHaveBeenCalled();
  expect(scrollTo.mock.calls).toEqual([
    [{ x: 320, y: 0, animated: false }],
    [{ x: 0, y: 0, animated: false }],
  ]);
});

it('S25 restores the default target when the host removes current during a move', async () => {
  const change = jest.fn();
  const content = (supplied: boolean) => (
    <KiCarousel label="Highlights" {...(supplied ? { current: 1 } : {})} onKiSlideChange={change}>
      {slides}
    </KiCarousel>
  );
  const view = await renderNavigation(content(true), groups, options);
  await fireEvent(viewport(), 'layout', layout(320, 260));
  await fireEvent.press(action('Next slide'));
  await view.rerender(navigationThemed(content(false), groups, options));
  await fireEvent(viewport(), 'momentumScrollEnd', scroll);
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByLabelText('1 of 3')).toBeOnTheScreen();
});
