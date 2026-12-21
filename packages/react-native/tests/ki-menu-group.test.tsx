// @native:ki-menu-group
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiMenuGroup } from '@kimen/react-native/ki-menu-group';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { compositeTests } from './composite-support.js';
import { themeSelector } from './theme-support.js';
import { first, hosts, styles } from './overlay-support.js';

const { overlayTheme } = compositeTests('ki-menu');

it.each(['onmars', 'material3'] as const)(
  'S22 preserves the %s Android group heading text rhythm without adding a focus stop',
  async (theme) => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    try {
      await render(
        overlayTheme(
          <KiMenuGroup label="File">
            <KiMenuItem>Open</KiMenuItem>
          </KiMenuGroup>,
          { theme: themeSelector(theme) },
        ),
      );
      expect(screen.getByText('File')).toBeOnTheScreen();
      const heading = first(
        hosts('View').filter(({ props }) => props.accessibilityLabel === 'File'),
      );
      expect(heading.props).toMatchObject({
        focusable: false,
        accessible: false,
        importantForAccessibility: 'yes',
      });
      const row = screen.getByRole('menuitem', { name: 'Open' });
      const rowHeight = Number(styles(row).minHeight);
      const lineHeight = Number(styles(screen.getByText('Open')).lineHeight);
      // The line box is centered in the action; its gap to the group title must
      // be at least the combined space above and below adjacent action lines.
      expect(
        Number(styles(heading).paddingBottom) + (rowHeight - lineHeight) / 2,
      ).toBeGreaterThanOrEqual(rowHeight - lineHeight);
      expect(styles(screen.getByText('File')).lineHeight).toBe(lineHeight);
      expect(screen.getByRole('menuitem', { name: 'Open' })).toBeEnabled();
    } finally {
      platform.restore();
    }
  },
);
