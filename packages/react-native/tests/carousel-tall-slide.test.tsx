// @native:ki-carousel
// @native:ki-carousel-item
// @spec:123-ki-carousel
import { KiCarousel } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';
import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-carousel-item';
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderNavigation } from './navigation-support.js';
import { Pressable, Text } from 'react-native';
import { styles } from './support.js';
import { layout } from './overlay-support.js';
const groups = [carousel, item];
const viewport = () => screen.getByTestId('kimen-carousel-viewport');

it('S11 S26 S28 scrolls a single full-screen slide after content grows at 200 percent text', async () => {
  const scale = 2;
  const scaled: typeof selectNativeTheme = (settings) =>
    selectNativeTheme({ ...settings, fontScale: scale });
  await renderNavigation(
    <KiCarousel label="Highlights" layout="full-screen">
      <KiCarouselItem>
        <Text allowFontScaling style={{ height: 320 * scale }}>
          Long slide
        </Text>
        <Pressable accessibilityRole="link" onPress={() => undefined}>
          <Text>End of slide</Text>
        </Pressable>
      </KiCarouselItem>
    </KiCarousel>,
    groups,
    { theme: scaled },
  );
  await fireEvent(viewport(), 'layout', layout(320, 320));
  await fireEvent(viewport(), 'contentSizeChange', 320, 684);
  expect(styles(viewport()).height).toBeLessThan(640);
  expect(viewport().props.scrollEnabled).toBe(true);
  expect(viewport().props.pagingEnabled).toBe(false);
  await fireEvent.scroll(viewport(), {
    nativeEvent: {
      contentOffset: { x: 0, y: 364 },
      contentSize: { width: 320, height: 684 },
      layoutMeasurement: { width: 320, height: 320 },
    },
  });
  expect(screen.getByRole('link', { name: 'End of slide' })).toBeOnTheScreen();
  expect(screen.getByText('Long slide').props.allowFontScaling).toBe(true);
  await fireEvent(viewport(), 'contentSizeChange', 320, 320);
  expect(viewport().props.scrollEnabled).toBe(false);
});
