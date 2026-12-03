// @spec:285-react-native-navigation-composites

import { KiCarousel } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';

import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { tokens as slide } from '@kimen/react-native/theme/onmars/ki-carousel-item';

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';

it('S3 cancels a queued carousel timer when the screen reader becomes active', async () => {
  jest.useFakeTimers();
  const listener = jest.spyOn(AccessibilityInfo, 'addEventListener');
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
  jest.useRealTimers();
});
