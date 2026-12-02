// @native:ki-badge
// @spec:010-ki-badge
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { tokens } from '@kimen/react-native/theme/onmars/ki-badge';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialBadge } from '@kimen/react-native/theme/material3/ki-badge';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const group = { groups: [tokens], scheme: 'light' as const };
const pill = () => first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));

it('S1 S2 S3 S4 S5 shows non-interactive text with the selected or default palette', async () => {
  const view = await renderThemed(<KiBadge>Active</KiBadge>, group);
  expect(screen.getByText('Active')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
  expect(pill().props.focusable).toBe(false);
  expect(styles(pill()).backgroundColor).toBe(tokens.select({})['ki-badge-neutral-bg']);
  await view.rerender(themed(<KiBadge tone="danger">Active</KiBadge>, group));
  expect(styles(pill()).backgroundColor).toBe(tokens.select({})['ki-badge-danger-bg']);
  expect(styles(screen.getByText('Active')).color).toBe(tokens.select({})['ki-badge-danger-fg']);
  await view.rerender(themed(<KiBadge tone={'unknown' as 'danger'}>Active</KiBadge>, group));
  expect(styles(pill()).backgroundColor).toBe(tokens.select({})['ki-badge-neutral-bg']);
});

it('S6 S7 changes metrics and paint with Material 3 and the dark scheme', async () => {
  const view = await renderThemed(<KiBadge size="xs">Active</KiBadge>, {
    theme: material,
    groups: [materialBadge],
  });
  expect(styles(pill())).toMatchObject({
    backgroundColor: materialBadge.select({})['ki-badge-neutral-bg'],
    minHeight: materialBadge.select({})['ki-badge-xs-height'],
  });
  await view.rerender(themed(<KiBadge>Active</KiBadge>, { ...group, scheme: 'dark' }));
  expect(styles(pill()).backgroundColor).toBe(
    tokens.select({ scheme: 'dark' })['ki-badge-neutral-bg'],
  );
});

it('S8 leaves an empty pill without accessible text or a control', async () => {
  await renderThemed(<KiBadge />, group);
  expect(screen.queryByRole('text')).toBeNull();
  expect(hosts('Text').every((node) => node.children.length === 0)).toBe(true);
});
