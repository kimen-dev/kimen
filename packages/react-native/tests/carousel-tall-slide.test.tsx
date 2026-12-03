// @native:ki-carousel
// @native:ki-carousel-item
// @spec:123-ki-carousel
import { KiCarousel } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';
import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-carousel-item';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderNavigation } from './navigation-support.js';
import { Pressable, ScrollView, Text } from 'react-native';
import { action } from './overlay-support.js';
import { styles } from './support.js';
import { layout } from './overlay-support.js';
const groups = [carousel, item];
const viewport = () => screen.getByTestId('kimen-carousel-viewport');

it('S11 S28 measures a 684 dp current slide and exposes its last action through the host scroll', async () => {
  const scale = 2;
  const scaled: typeof selectNativeTheme = (settings) =>
    selectNativeTheme({ ...settings, fontScale: scale });
  const open = jest.fn();
  await renderNavigation(
    <ScrollView testID="host-scroll">
      <KiCarousel label="Highlights" layout="full-screen">
        <KiCarouselItem>First</KiCarouselItem>
        <KiCarouselItem>
          <Text allowFontScaling style={{ height: 320 * scale }}>
            Long slide
          </Text>
          <Pressable accessibilityRole="link" onPress={open}>
            <Text>End of slide</Text>
          </Pressable>
        </KiCarouselItem>
        <KiCarouselItem>Last</KiCarouselItem>
      </KiCarousel>
    </ScrollView>,
    groups,
    { theme: scaled },
  );
  const pages = viewport().queryAll(
    (node) => typeof node.props.onLayout === 'function' && node.props.testID === undefined,
  );
  expect(pages).toHaveLength(3);
  const [first, second] = pages;
  if (!first || !second) throw new Error('Expected the first two carousel pages');
  await fireEvent(first, 'layout', layout(320, 180));
  await fireEvent(second, 'layout', layout(320, 684));
  await fireEvent.press(action('Next slide'));
  expect(styles(viewport()).height).toBe(684);
  expect(viewport().props.horizontal).toBe(true);
  expect(screen.getByTestId('host-scroll')).toBeOnTheScreen();
  const end = screen.getByRole('link', { name: 'End of slide' });
  await fireEvent.press(end);
  expect(open).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Long slide').props.allowFontScaling).toBe(true);
});
