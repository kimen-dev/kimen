// @native:ki-menu-item
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-menu';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import { first, hosts, material, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests([menuBase, menuMd]);

it('S2 S3 S7 S13 reports enabled actions once and changes checked state only on activation', async () => {
  const author = jest.fn();
  await renderOverlay(
    <>
      <KiMenuItem value="a" type="checkbox">
        Alpha
      </KiMenuItem>
      <KiMenuItem value="b" type="radio" onClick={author}>
        Bravo
      </KiMenuItem>
      <KiMenuItem value="r" type="checkbox" disabled>
        Restricted
      </KiMenuItem>
    </>,
  );
  const bravo = screen.getByRole('radio', { name: 'Bravo' });
  const blocked = screen.getByRole('checkbox', { name: 'Restricted' });
  expect(state(blocked).disabled).toBe(true);
  await fireEvent(bravo, 'focus');
  await fireEvent(blocked, 'accessibilityTap');
  expect(author).not.toHaveBeenCalled();
  expect(state(bravo).checked).toBe(false);
  await fireEvent(bravo, 'accessibilityTap');
  expect(author).toHaveBeenCalledTimes(1);
  expect(state(screen.getByRole('radio', { name: 'Bravo' })).checked).toBe(true);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Alpha' }));
  expect(state(screen.getByRole('checkbox', { name: 'Alpha' })).checked).toBe(true);
});

it('S18 changes action paint when brand, scheme and checked state change', async () => {
  const row = () => screen.getByRole('checkbox', { name: 'Pin' });
  const view = await renderOverlay(<KiMenuItem type="checkbox">Pin</KiMenuItem>);
  const background = styles(row()).backgroundColor;
  await view.rerender(
    overlayTheme(
      <KiMenuItem type="checkbox" checked>
        Pin
      </KiMenuItem>,
      { theme: material, scheme: 'dark' },
    ),
  );
  expect(state(row()).checked).toBe(true);
  expect(styles(row()).backgroundColor).not.toBe(background);
});

it('S13 leaves disabled Android actions in the accessibility tree without a hardware focus stop', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  try {
    await renderOverlay(<KiMenuItem disabled>Restricted</KiMenuItem>);
    const row = first(
      hosts('View').filter((node) => node.props.accessibilityLabel === 'Restricted'),
    );
    expect(row.props).toMatchObject({
      accessible: false,
      focusable: false,
      importantForAccessibility: 'yes',
      accessibilityState: { disabled: true },
    });
  } finally {
    platform.restore();
  }
});
