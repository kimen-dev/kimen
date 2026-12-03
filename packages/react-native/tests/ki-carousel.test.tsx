// @native:ki-carousel
// @native:ki-carousel-item
// @spec:123-ki-carousel
import { KiCarousel } from '@kimen/react-native/ki-carousel';
import type { KiCarouselProps } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';
import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { tokens as slide } from '@kimen/react-native/theme/onmars/ki-carousel-item';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { AccessibilityInfo, I18nManager, Platform, Pressable, Text } from 'react-native';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action, layout } from './overlay-support.js';
import { announce, styles } from './support.js';

const groups = [carousel, slide];
const highlights = (count = 3) =>
  Array.from({ length: count }, (_, i) => (
    <KiCarouselItem key={i} preview={`Preview ${String(i + 1)}`}>
      Highlight {i + 1}
    </KiCarouselItem>
  ));
const viewport = () => screen.getByTestId('kimen-carousel-viewport');
const position = (index: number, count: number) =>
  screen.getByLabelText(`Slide position, ${String(index)} of ${String(count)}`);

afterEach(() => {
  jest.useRealTimers();
});

it('S1 S2 S5 S6 S7 uses logical leading indexes and notifies once after committing a new page', async () => {
  const onChange = jest.fn();
  const spoken = announce();
  await renderNavigation(
    <KiCarousel
      label="Highlights"
      loop
      slidesPerView={2}
      slidesPerMove={2}
      onKiSlideChange={onChange}
    >
      {highlights(5)}
    </KiCarousel>,
    groups,
  );
  expect(screen.getByLabelText('Highlights')).toBeOnTheScreen();
  expect(screen.getByLabelText('1 of 5')).toBeOnTheScreen();
  expect(screen.getByLabelText('2 of 5')).toBeOnTheScreen();
  expect(screen.queryByLabelText('3 of 5')).toBeNull();
  await fireEvent(action('Next slide'), 'accessibilityTap');
  expect(position(3, 5)).toBeOnTheScreen();
  expect(action('Next slide')).toBeOnTheScreen();
  expect(onChange).toHaveBeenLastCalledWith({ index: 3 });
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('3 of 5', { queue: true });
  await fireEvent.press(action('Next slide'));
  expect(position(4, 5)).toBeOnTheScreen();
  await fireEvent.press(action('Next slide'));
  expect(position(1, 5)).toBeOnTheScreen();
});

it('S3 S16 S26 snaps ScrollView offsets in logical order and retains the measured width', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  await renderNavigation(
    <KiCarousel label="Highlights" onKiSlideChange={change}>
      {highlights(4)}
    </KiCarousel>,
    groups,
    { tokens: { 'ki-carousel-gap': 0 } },
  );
  await fireEvent(viewport(), 'layout', layout(320, 260));
  expect(viewport().props.pagingEnabled).toBe(true);
  expect(viewport().props.snapToOffsets).toEqual([0, 320, 640, 960]);
  expect(styles(viewport()).direction).toBe('rtl');
  await fireEvent(viewport(), 'scrollBeginDrag');
  await fireEvent(viewport(), 'momentumScrollEnd', {
    nativeEvent: {
      contentOffset: { x: 640, y: 0 },
      contentSize: { width: 1280, height: 260 },
      layoutMeasurement: { width: 320, height: 260 },
    },
  });
  expect(position(2, 4)).toBeOnTheScreen();
  expect(change).toHaveBeenCalledWith({ index: 2 });
  expect(viewport().props.snapToOffsets).toEqual([0, 320, 640, 960]);
});

it('S4 S18 S25 keeps controller methods stable with fresh state and silent host changes', async () => {
  const ref =
    createRef<
      NonNullable<KiCarouselProps['carouselRef']> extends React.Ref<infer Value> ? Value : never
    >();
  const change = jest.fn();
  const view = await renderNavigation(
    <KiCarousel label="Highlights" carouselRef={ref} navigation={false} onKiSlideChange={change}>
      {highlights()}
    </KiCarousel>,
    groups,
  );
  expect(screen.queryByRole('button', { name: 'Next slide' })).toBeNull();
  expect(position(1, 3)).toBeOnTheScreen();
  const controller = ref.current;
  await act(async () => {
    await controller?.goTo(3);
  });
  expect(position(3, 3)).toBeOnTheScreen();
  expect(change).toHaveBeenCalledWith({ index: 3 });
  await view.rerender(
    navigationThemed(
      <KiCarousel
        label="Highlights"
        carouselRef={ref}
        current={2}
        loop
        pagination={false}
        onKiSlideChange={change}
      >
        {highlights()}
      </KiCarousel>,
      groups,
    ),
  );
  expect(ref.current).toBe(controller);
  expect(screen.getByLabelText('2 of 3')).toBeOnTheScreen();
  expect(screen.queryByText('2 of 3')).toBeNull();
  expect(change).toHaveBeenCalledTimes(1);
  await act(async () => {
    await controller?.next();
  });
  expect(change).toHaveBeenLastCalledWith({ index: 3 });
  expect(action('Next slide')).toBeOnTheScreen();
});

it('S8 S9 S10 S21 S22 S23 gates automatic rotation on intervals, focus, pause and mouse hover', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const change = jest.fn();
  const content = (autoplay: number) => (
    <KiCarousel label="Highlights" autoplay={autoplay} loop onKiSlideChange={change}>
      {highlights()}
    </KiCarousel>
  );
  const view = await renderNavigation(content(1), groups);
  await act(() => {
    jest.advanceTimersByTime(4999);
  });
  expect(change).not.toHaveBeenCalled();
  await act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(change).toHaveBeenCalledTimes(1);
  expect(position(2, 3)).toBeOnTheScreen();
  await fireEvent(action('Next slide'), 'focus');
  await act(() => {
    jest.advanceTimersByTime(8000);
  });
  expect(change).toHaveBeenCalledTimes(1);
  await fireEvent.press(action('Play'));
  await fireEvent.press(action('Pause'));
  expect(position(2, 3)).toBeOnTheScreen();
  await view.rerender(navigationThemed(content(8000), groups));
  await fireEvent.press(action('Play'));
  const region = screen.getByLabelText('Highlights').parent;
  if (!region) throw new Error('Expected the named carousel region');
  await fireEvent(region, 'pointerEnter', {
    nativeEvent: { pointerType: 'mouse' },
  });
  await act(() => {
    jest.advanceTimersByTime(8000);
  });
  expect(change).toHaveBeenCalledTimes(1);
  await fireEvent(region, 'pointerLeave');
  await act(() => {
    jest.advanceTimersByTime(7999);
  });
  expect(change).toHaveBeenCalledTimes(1);
  await act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(change).toHaveBeenCalledTimes(2);
});

it('S11 S12 S19 S20 S27 S28 keeps the full content and its action accessible while previews stay silent', async () => {
  const open = jest.fn();
  const content = (mode: NonNullable<KiCarouselProps['layout']>) => (
    <KiCarousel label="Highlights" layout={mode}>
      <KiCarouselItem preview="Brief intro">Intro</KiCarouselItem>
      <KiCarouselItem preview="Brief details">
        <Pressable accessibilityRole="link" onPress={open}>
          <Text>Learn more</Text>
        </Pressable>
      </KiCarouselItem>
      <KiCarouselItem preview="Brief recap">Recap</KiCarouselItem>
    </KiCarousel>
  );
  const view = await renderNavigation(content('multi-browse'), groups);
  expect(screen.queryByRole('link', { name: 'Learn more' })).toBeNull();
  expect(screen.queryByText('Brief details')).toBeNull();
  await fireEvent.press(action('Next slide'));
  await fireEvent.press(screen.getByRole('link', { name: 'Learn more' }));
  expect(open).toHaveBeenCalledTimes(1);
  for (const mode of ['uncontained', 'hero', 'full-screen'] as const) {
    await view.rerender(navigationThemed(content(mode), groups));
    expect(screen.getByRole('link', { name: 'Learn more' })).toBeOnTheScreen();
    expect(position(2, 3)).toBeOnTheScreen();
  }
  await fireEvent.press(action('Next slide'));
  expect(screen.getByText('Recap')).toBeOnTheScreen();
});

it('S13 S14 S15 S17 S29 S30 S31 keeps contrast outlines and token paint on large reduced-motion controls', async () => {
  const motion: typeof selectNativeTheme = (settings) =>
    selectNativeTheme({ ...settings, reducedMotion: true, increasedContrast: true });
  const change = jest.fn();
  await renderNavigation(
    <KiCarousel label="Highlights" autoplay={1} loop onKiSlideChange={change}>
      {highlights()}
    </KiCarousel>,
    groups,
    { theme: motion, scheme: 'dark', tokens: { 'ki-carousel-control-bg': 'yellow' } },
  );
  await fireEvent(viewport(), 'layout', layout(320, 240));
  expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  const next = action('Next slide');
  expect(styles(next).backgroundColor).toBe('yellow');
  expect(styles(next).minWidth).toBeGreaterThanOrEqual(44);
  expect(styles(next).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(next, 'focus');
  expect(styles(next).outlineWidth).toBeGreaterThan(0);
  await fireEvent.press(next);
  expect(position(2, 3)).toBeOnTheScreen();
  expect(change).toHaveBeenCalledTimes(1);
});
