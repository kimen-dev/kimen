// @native:ki-pagination
// @spec:290-component-landmarks
import { expect, it } from '@jest/globals';
import { KiPagination } from '@kimen/react-native/ki-pagination';
import { tokens as pagination } from '@kimen/react-native/theme/onmars/ki-pagination';
import { View } from 'react-native';
import { renderData } from './data-support.js';
import { hosts } from './support.js';

it('S2 names each native navigation group with its default or authored label', async () => {
  await renderData(
    <View>
      <KiPagination pages={3} />
      <KiPagination pages={3} label="Review pages" />
    </View>,
    [pagination],
  );
  expect(
    hosts('View')
      .filter(({ props }) => props.role === 'navigation')
      .map(({ props }) => props.accessibilityLabel),
  ).toEqual(['Pagination', 'Review pages']);
});
