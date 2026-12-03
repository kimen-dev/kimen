// @native:ki-carousel
// @spec:123-ki-carousel
import { KiCarousel } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { styles } from './support.js';
import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-carousel-item';
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent } from '@testing-library/react-native';
import { renderNavigation } from './navigation-support.js';
import { AccessibilityInfo } from 'react-native';
import { action } from './overlay-support.js';
const groups = [carousel, item];
const slides = ['Alpha', 'Bravo', 'Charlie'].map((title) => (
  <KiCarouselItem key={title}>{title}</KiCarouselItem>
));

afterEach(() => {
  jest.useRealTimers();
});

it('S9 pauses and restarts rotation with the same translated name for both actions', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const change = jest.fn();
  await renderNavigation(
    <KiCarousel
      label="Highlights"
      autoplay={5000}
      pauseLabel="Toggle rotation"
      playLabel="Toggle rotation"
      onKiSlideChange={change}
    >
      {slides}
    </KiCarousel>,
    groups,
  );
  const toggle = action('Toggle rotation');
  await fireEvent.press(toggle);
  await act(() => {
    jest.advanceTimersByTime(6000);
  });
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(toggle);
  await act(() => {
    jest.advanceTimersByTime(5000);
  });
  expect(change).toHaveBeenCalledWith({ index: 2 });
});

const touch = {
  currentTarget: 1,
  persist() {
    return undefined;
  },
  nativeEvent: { pageX: 1, pageY: 1 },
};

it.each(['light', 'dark'] as const)(
  'S30 S31 distinguishes hover and press paint in the %s scheme without shrinking its touch target',
  async (scheme) => {
    await renderNavigation(<KiCarousel label="Highlights">{slides}</KiCarousel>, groups, {
      scheme,
      tokens: {
        'ki-surface-s1': 'blue',
        'ki-carousel-control-bg': 'yellow',
        'ki-carousel-control-active-border': 'green',
        'ki-outline-control': 'purple',
        'ki-carousel-control-icon-press-transform': [{ scale: 0.92 }],
      },
    });
    const next = action('Next slide');
    expect(styles(next).backgroundColor).toBe('yellow');
    await fireEvent(next, 'hoverIn');
    expect(styles(next)).toMatchObject({ backgroundColor: 'blue', borderColor: 'purple' });
    await fireEvent(next, 'responderGrant', touch);
    expect(styles(next)).toMatchObject({
      backgroundColor: 'yellow',
      borderColor: 'green',
      minHeight: 44,
      minWidth: 44,
    });
    expect(
      next.queryAll((node) => JSON.stringify(styles(node).transform) === '[{"scale":0.92}]'),
    ).toHaveLength(1);
    await fireEvent(next, 'responderTerminate', touch);
  },
);

it('S31 keeps the pressed boundary and removes glyph motion under reduced motion', async () => {
  const theme: typeof selectNativeTheme = (settings) =>
    selectNativeTheme({ ...settings, reducedMotion: true });
  await renderNavigation(<KiCarousel label="Highlights">{slides}</KiCarousel>, groups, {
    theme,
    tokens: { 'ki-carousel-control-active-border': 'green' },
  });
  const next = action('Next slide');
  await fireEvent(next, 'responderGrant', touch);
  expect(styles(next).borderColor).toBe('green');
  expect(next.queryAll((node) => styles(node).transform !== undefined)).toHaveLength(0);
  await fireEvent(next, 'responderTerminate', touch);
});

it.each(['press', 'accessibilityTap'] as const)(
  'S9 decides %s from the current state after a canceled Pause gesture',
  async (activate) => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const change = jest.fn();
    await renderNavigation(
      <KiCarousel label="Highlights" autoplay={5000} onKiSlideChange={change}>
        {slides}
      </KiCarousel>,
      groups,
    );
    const pause = action('Pause');
    await fireEvent(pause, 'responderGrant', touch);
    await fireEvent(pause, 'focus');
    await fireEvent(pause, 'responderTerminate', touch);
    await fireEvent(action('Play'), activate);
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(change).toHaveBeenCalledWith({ index: 2 });
  },
);
