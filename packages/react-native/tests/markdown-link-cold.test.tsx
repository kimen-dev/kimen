// @native:ki-markdown
// @spec:130-ki-markdown
import { expect, it, jest } from '@jest/globals';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { renderThemed } from './support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S3 S7 shows the link text before the control arrives and routes its later activation', async () => {
  const release = holdLazyImports();
  const route = jest.fn();
  await renderThemed(<KiMarkdown srcText="# [Guide](/guide)" />, {
    groups: [markdown, checkbox, link],
    onNavigate: route,
  });
  expect(screen.getByText('Guide')).toBeOnTheScreen();
  expect(screen.queryByRole('link', { name: 'Guide' })).toBeNull();
  await act(release);
  await fireEvent.press(screen.getByRole('link', { name: 'Guide' }));
  expect(route.mock.calls).toEqual([['/guide']]);
});

it('S6 shows the image description before the allowed image renderer loads', async () => {
  const release = holdLazyImports();
  await renderThemed(
    <KiMarkdown allowImages srcText="![Release chart](https://example.test/chart.png)" />,
    { groups: [markdown, checkbox, link] },
  );
  expect(screen.getByText('Release chart')).toBeOnTheScreen();
  expect(screen.queryByRole('image', { name: 'Release chart' })).toBeNull();
  await act(release);
  expect(screen.getByRole('image', { name: 'Release chart' })).toBeOnTheScreen();
});

it('S14 keeps task text visible before native task indicators are ready', async () => {
  const release = holdLazyImports();
  await renderThemed(<KiMarkdown srcText={'- [x] Prepare release\n- [ ] Notify team'} />, {
    groups: [markdown, checkbox],
  });
  expect(screen.getByText('Prepare release\nNotify team')).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox', { name: 'Prepare release' })).toBeNull();
  await act(release);
  expect(
    screen.getByRole('checkbox', { name: 'Prepare release', checked: true }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Notify team', checked: false })).toBeOnTheScreen();
});
