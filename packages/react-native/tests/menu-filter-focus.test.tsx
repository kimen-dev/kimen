// @native:ki-menu
// @spec:081-ki-menu
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-menu';
import { compositeTests } from './composite-support.js';
import { styles } from './overlay-support.js';

import { hosts } from './overlay-support.js';

const { renderOverlay } = compositeTests([menuBase, menuMd]);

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
