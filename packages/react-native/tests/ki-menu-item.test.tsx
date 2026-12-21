// @native:ki-menu-item
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { state } from './support.js';
import { themeSelector } from './theme-support.js';
import { compositeTests } from './composite-support.js';
import { first, hosts, material, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-menu');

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

it.each(['onmars', 'material3'] as const)(
  'S18 uses %s selected paint in light and dark and keeps inline insets',
  async (name) => {
    for (const scheme of ['light', 'dark'] as const) {
      const view = await renderOverlay(
        <>
          <KiMenuItem type="checkbox" checked>
            Pin
          </KiMenuItem>
          <KiMenuItem type="checkbox">Other</KiMenuItem>
          <KiMenuItem type="checkbox" checked disabled>
            Blocked
          </KiMenuItem>
          <KiMenuItem type="checkbox" disabled>
            Unavailable
          </KiMenuItem>
        </>,
        { theme: themeSelector(name), scheme },
      );
      const selected = screen.getByRole('checkbox', { name: 'Pin' });
      const ordinary = screen.getByRole('checkbox', { name: 'Other' });
      expect(styles(selected)).toMatchObject({
        paddingHorizontal: 8,
        paddingVertical: 2,
        minHeight: 44,
      });
      expect(styles(screen.getByText('Blocked')).color).toBe(
        styles(screen.getByText('Unavailable')).color,
      );
      if (name === 'material3') {
        expect(styles(selected).backgroundColor).toBe(styles(ordinary).backgroundColor);
        expect(styles(screen.getByText('Pin')).color).toBe(styles(screen.getByText('Other')).color);
      } else {
        expect(styles(selected).backgroundColor).toBe(scheme === 'light' ? '#ffebe5' : '#452319');
        expect(styles(screen.getByText('Pin')).color).toBe(
          scheme === 'light' ? '#9a3715' : '#dca594',
        );
      }
      await view.unmount();
    }
  },
);
