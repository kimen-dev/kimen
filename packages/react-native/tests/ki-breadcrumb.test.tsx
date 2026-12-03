// @native:ki-breadcrumb
// @native:ki-breadcrumb-item
// @spec:096-ki-breadcrumb
import { KiBreadcrumb } from '@kimen/react-native/ki-breadcrumb';
import { KiBreadcrumbItem } from '@kimen/react-native/ki-breadcrumb-item';
import { tokens as trail } from '@kimen/react-native/theme/onmars/ki-breadcrumb';
import { tokens as materialTrail } from '@kimen/react-native/theme/material3/ki-breadcrumb';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Text } from 'react-native';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action, modal, modalContainer } from './overlay-support.js';
import { state, styles } from './support.js';

const names = ['Workspace', 'Projects', 'Kimen', 'Packages', 'Releases', 'Settings'];
const items = (levels = names) =>
  levels.map((label) => (
    <KiBreadcrumbItem key={label} href={`/${label}`}>
      {label}
    </KiBreadcrumbItem>
  ));

it('S1 S3 S6 S11 S13 shows one link per ancestor and follows the last level silently', async () => {
  const view = await renderNavigation(
    <KiBreadcrumb label="Project path">{items(names.slice(0, 3))}</KiBreadcrumb>,
    [trail],
  );
  expect(screen.getByLabelText('Project path')).toBeOnTheScreen();
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(2);
  expect(links[0]).toHaveAccessibleName('Workspace');
  expect(links[1]).toHaveAccessibleName('Projects');
  expect(screen.getByLabelText('Kimen, current page').props.onPress).toBeUndefined();
  await view.rerender(
    navigationThemed(<KiBreadcrumb>{items(names.slice(0, 4))}</KiBreadcrumb>, [trail]),
  );
  expect(screen.getByRole('link', { name: 'Kimen' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Packages, current page')).toBeOnTheScreen();
});

it('S2 S4 S5 S10 S12 opens a static modal with ordered accessible links and closes on platform dismissal', async () => {
  const route = jest.fn();
  await renderNavigation(<KiBreadcrumb maxItems={4}>{items()}</KiBreadcrumb>, [trail], {
    onNavigate: route,
  });
  const more = action('Show 3 more levels');
  expect(state(more).expanded).toBe(false);
  expect(screen.queryByRole('link', { name: 'Projects' })).toBeNull();
  await fireEvent(more, 'accessibilityTap');
  expect(modal().props.animationType).toBe('none');
  expect(modalContainer().props.accessibilityViewIsModal).toBe(true);
  const links = screen.getAllByRole('link').slice(-3);
  expect(links[0]).toHaveAccessibleName('Projects');
  expect(links[1]).toHaveAccessibleName('Kimen');
  expect(links[2]).toHaveAccessibleName('Packages');
  await fireEvent(modal(), 'requestClose');
  expect(state(action('Show 3 more levels')).expanded).toBe(false);
  await fireEvent.press(action('Show 3 more levels'));
  await fireEvent.press(screen.getByRole('link', { name: 'Kimen' }));
  expect(route).toHaveBeenCalledTimes(1);
  expect(route).toHaveBeenCalledWith('/Kimen');
  expect(screen.queryByText('Kimen')).toBeNull();
});

it('S7 S8 S9 S14 paints routed links with theme tokens and keeps scaled labels inside RTL touch targets', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderNavigation(
    <KiBreadcrumb maxItems={4}>
      <KiBreadcrumbItem key="Workspace" href="/Workspace" accessibilityLabel="Workspace route">
        <Text>Workspace</Text>
      </KiBreadcrumbItem>
      {items(names.slice(1))}
    </KiBreadcrumb>,
    [materialTrail],
    { theme: material, scheme: 'dark', tokens: { 'ki-breadcrumb-fg': 'yellow' } },
  );
  const link = screen.getByRole('link', { name: 'Workspace route' });
  const other = screen.getByRole('link', { name: 'Releases' });
  expect(styles(screen.getByText('Releases')).color).toBe('yellow');
  expect(styles(link).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(other).minWidth).toBeGreaterThanOrEqual(44);
  expect(styles(action('Show 3 more levels')).minHeight).toBeGreaterThanOrEqual(44);
  expect(screen.getByText('Workspace').props.allowFontScaling).not.toBe(false);
  expect(
    screen.container.queryAll((node) => styles(node).direction === 'rtl').length,
  ).toBeGreaterThan(0);
});

it('S11 routes guarded accessible activation and runs the authored callback once', async () => {
  const onClick = jest.fn();
  const route = jest.fn();
  await renderNavigation(
    <KiBreadcrumbItem href="javascript:noop" onClick={onClick}>
      Archive
    </KiBreadcrumbItem>,
    [trail],
    { onNavigate: route },
  );
  await fireEvent(screen.getByRole('link', { name: 'Archive' }), 'accessibilityTap');
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(route).not.toHaveBeenCalled();
});
