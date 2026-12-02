// @native:ki-pagination
// @spec:100-ki-pagination
import { expect, it } from '@jest/globals';
import { KiPagination } from '@kimen/react-native/ki-pagination';
import { tokens as pagination } from '@kimen/react-native/theme/onmars/ki-pagination';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderData } from './data-support.js';
import { first, hosts } from './support.js';

it('S7 names the actual page action host in Fabric', async () => {
  await renderData(<KiPagination page={5} pages={12} pageLabel="Results page {page}" />, [
    pagination,
  ]);
  const nav = first(hosts('View').filter(({ props }) => props.role === 'navigation'));
  await fireEvent(nav, 'layout', { nativeEvent: { layout: { width: 480 } } });
  expect(screen.getByRole('button', { name: 'Results page 6' }).props.accessibilityLabel).toBe(
    'Results page 6',
  );
});
