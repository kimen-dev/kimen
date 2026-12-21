// @spec:087-ki-empty-state
// @native:ki-empty-state
import '@kimen/react-native/icons/inbox';

import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Platform, Pressable, Text } from 'react-native';

import { KiEmptyState } from '@kimen/react-native/ki-empty-state';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens } from '@kimen/react-native/theme/onmars/ki-empty-state';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialCard } from '@kimen/react-native/theme/material3/ki-card';
import { tokens as materialEmpty } from '@kimen/react-native/theme/material3/ki-empty-state';

import { first, hosts, renderThemed, styles, themed } from './support.js';

const theme = { groups: [tokens, card] };

it('S1 S2 S4 S6 S9 S11 S16 renders a passive heading, description and independent action', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const activate = jest.fn();
  const action = (
    <Pressable accessibilityRole="button" onPress={activate}>
      <Text>Create a project</Text>
    </Pressable>
  );
  const view = await renderThemed(
    <KiEmptyState heading="No projects" iconName="inbox" actions={action}>
      Create one to start.
    </KiEmptyState>,
    theme,
  );
  expect(screen.getByText('No projects').props).toMatchObject({
    accessibilityRole: 'header',
    accessible: false,
  });
  expect(screen.getByText('Create one to start.')).toBeOnTheScreen();
  expect(styles(screen.getByText('Create one to start.')).fontWeight).toBe(500);
  expect(hosts('RNSVGSvgView')).toHaveLength(1);
  expect(screen.queryByRole('image')).toBeNull();
  await userEvent.setup().press(screen.getByRole('button', { name: 'Create a project' }));
  expect(activate).toHaveBeenCalledTimes(1);
  await view.rerender(
    themed(
      <KiEmptyState heading="No projects" iconName="inbox" media={<Text>Illustration</Text>} />,
      theme,
    ),
  );
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  expect(screen.getByText('Illustration', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S3 S7 S8 S10 S12 S13 S14 takes size, inset, surface and reading direction from the theme', async () => {
  const view = await renderThemed(<KiEmptyState heading="No projects" />, theme);
  const surface = () => styles(first(hosts('View')));
  const embedded = surface();
  const headingSize = Number(styles(screen.getByText('No projects')).fontSize);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await view.rerender(
    themed(<KiEmptyState heading="No projects" size="sm" surface="card" actions="Next" />, {
      theme: (settings) => material({ ...settings, increasedContrast: true }),
      scheme: 'dark',
      density: 'touch',
      groups: [materialEmpty, materialCard],
    }),
  );
  expect(surface().backgroundColor).not.toBe(embedded.backgroundColor);
  expect(surface().direction).toBe('rtl');
  expect(surface().paddingInline).toBeGreaterThan(0);
  expect(styles(screen.getByText('No projects')).fontSize).toBeLessThan(headingSize);
  expect(screen.getByText('Next')).toBeOnTheScreen();
});

it('S5 announces a changed result politely', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speak = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined);
  const view = await renderThemed(<KiEmptyState heading="No projects" announce />, theme);
  await view.rerender(themed(<KiEmptyState heading="No archived projects" announce />, theme));
  expect(speak).toHaveBeenLastCalledWith('No archived projects', { queue: true });
});

it.each(['light', 'dark'] as const)(
  'S12 leaves the material3 surrounding surface visible with a 24dp inset in %s',
  async (scheme) => {
    await renderThemed(<KiEmptyState heading="No projects" testID="empty" />, {
      theme: material,
      scheme,
      groups: [materialEmpty],
    });
    expect(styles(screen.getByTestId('empty'))).toMatchObject({
      backgroundColor: '#00000000',
      paddingInline: 24,
      paddingBlock: 24,
    });
  },
);
