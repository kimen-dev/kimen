// @spec:278-react-native-display-primitives
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { tokens } from '@kimen/react-native/theme/onmars/ki-avatar';
import { first, hosts, renderThemed, themed } from './support.js';

it('S1 retries a new portrait URL after failure without losing its accessible name', async () => {
  const options = { groups: [tokens] };
  const label = 'Ana García';
  const view = await renderThemed(<KiAvatar src="/first" label={label} initials="AG" />, options);
  await fireEvent(first(hosts('Image')), 'error');
  expect(screen.getByText('AG', { includeHiddenElements: true })).toBeOnTheScreen();
  await view.rerender(themed(<KiAvatar src="/replacement" label={label} initials="AG" />, options));
  expect(first(hosts('Image')).props.source).toEqual({ uri: '/replacement' });
  expect(screen.getByRole('image', { name: label })).toBeOnTheScreen();
});
