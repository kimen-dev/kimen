// @native:ki-menu
// @spec:081-ki-menu
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { compositeTests } from './composite-support.js';
import { first, hosts, styles } from './overlay-support.js';

const { renderOverlay } = compositeTests('ki-menu');

it('S21 gives the native filter a themed outline on focus and removes it on blur', async () => {
  await renderOverlay(
    <KiMenu open filterLabel="Search">
      <KiMenuItem>Open</KiMenuItem>
    </KiMenu>,
  );
  const filter = screen.getByLabelText('Search');
  const outline = () => hosts('View').some((node) => Number(styles(node).outlineWidth) > 0);
  expect(outline()).toBe(false);
  await fireEvent(filter, 'focus');
  expect(outline()).toBe(true);
  await fireEvent(filter, 'blur');
  expect(outline()).toBe(false);
});

it('S10 S19 S21 shows the named search affordance and reserves a full focus ring around both controls', async () => {
  await renderOverlay(
    <KiMenu open filterLabel="Search actions" clearLabel="Clear search">
      <KiMenuItem>Open</KiMenuItem>
    </KiMenu>,
  );
  const filter = screen.getByLabelText('Search actions');
  expect(filter).toHaveProp('placeholder', 'Search actions');
  expect(filter.props.placeholderTextColor).toBeDefined();
  expect(hosts('RNSVGSvgView').length).toBeGreaterThan(0);
  await fireEvent.changeText(filter, 'Op');
  await fireEvent(filter, 'focus');
  const row = first(hosts('View').filter((node) => Number(styles(node).outlineWidth) > 0));
  expect(row.queryAll((node) => node === filter)).toHaveLength(1);
  expect(row.queryAll((node) => node.props.accessibilityLabel === 'Clear search')).toHaveLength(1);
  expect(Number(styles(row).margin)).toBeGreaterThanOrEqual(
    Number(styles(row).outlineWidth) + Number(styles(row).outlineOffset),
  );
  const clear = screen.getByRole('button', { name: 'Clear search' });
  await fireEvent(filter, 'blur');
  await fireEvent(clear, 'focus');
  expect(styles(row).outlineWidth).toBeGreaterThan(0);
  await fireEvent(clear, 'blur');
  expect(styles(row).outlineWidth).toBeUndefined();
});
