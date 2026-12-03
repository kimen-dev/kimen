// @native:ki-pagination
// @spec:100-ki-pagination
import { expect, it, jest } from '@jest/globals';
import { KiPagination } from '@kimen/react-native/ki-pagination';
import { tokens as pagination } from '@kimen/react-native/theme/onmars/ki-pagination';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderData } from './data-support.js';
import { first, hosts, state } from './support.js';

it('S5 follows the current destination without requesting a page change', async () => {
  const route = jest.fn();
  const request = jest.fn<NonNullable<Parameters<typeof KiPagination>[0]['onKiPageChange']>>();
  await renderData(
    <KiPagination page={5} pages={12} hrefTemplate="?page={page}" onKiPageChange={request} />,
    [pagination],
    { onNavigate: route },
  );
  await fireEvent(
    first(hosts('View').filter(({ props }) => props.role === 'navigation')),
    'layout',
    { nativeEvent: { layout: { width: 480 } } },
  );
  const current = screen.getByRole('link', { name: 'Page 5' });
  expect(state(current).selected).toBe(true);
  await fireEvent.press(current);
  expect(route).toHaveBeenCalledTimes(1);
  expect(route).toHaveBeenCalledWith('?page=5');
  expect(request).not.toHaveBeenCalled();
});
