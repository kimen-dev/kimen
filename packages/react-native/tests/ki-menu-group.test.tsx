// @native:ki-menu-group
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiMenuGroup } from '@kimen/react-native/ki-menu-group';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-menu';
import { compositeTests } from './composite-support.js';
import { first, hosts, styles } from './overlay-support.js';

const { overlayTheme } = compositeTests([menuBase, menuMd]);

it('S22 leaves a token gap below the Android menu group heading without adding a focus stop', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  try {
    await render(
      overlayTheme(
        <KiMenuGroup label="File">
          <KiMenuItem>Open</KiMenuItem>
        </KiMenuGroup>,
      ),
    );
    expect(screen.getByText('File')).toBeOnTheScreen();
    const heading = first(hosts('View').filter(({ props }) => props.accessibilityLabel === 'File'));
    expect(heading.props).toMatchObject({
      focusable: false,
      accessible: false,
      importantForAccessibility: 'yes',
    });
    expect(styles(heading).paddingBottom).toBeGreaterThan(0);
    expect(screen.getByRole('menuitem', { name: 'Open' })).toBeEnabled();
  } finally {
    platform.restore();
  }
});
