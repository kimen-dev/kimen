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
import { AccessibilityInfo, I18nManager, Text, View } from 'react-native';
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
  expect(screen.getByText('Kimen').parent?.props.onPress).toBeUndefined();
  expect(screen.getByText('Kimen').parent).toHaveAccessibilityValue({ text: 'current page' });
  await view.rerender(
    navigationThemed(<KiBreadcrumb>{items(names.slice(0, 4))}</KiBreadcrumb>, [trail]),
  );
  expect(screen.getByRole('link', { name: 'Kimen' })).toBeOnTheScreen();
  expect(screen.getByText('Packages').parent).toHaveAccessibleName('Packages');
  expect(screen.getByText('Packages').parent).toHaveAccessibilityValue({ text: 'current page' });
});

it('S2 S4 S5 S10 S12 opens a static modal with ordered accessible links and closes on platform dismissal', async () => {
  const route = jest.fn();
  const hardware = jest.spyOn(
    (View as unknown as { prototype: { focus: () => void } }).prototype,
    'focus',
  );
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
      props.accessibilityLabel === 'Projects' ? 101 : 102,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  await renderNavigation(
    <KiBreadcrumb maxItems={4}>
      {names.map((label) => (
        <KiBreadcrumbItem key={label} href={`/${label}`} accessibilityLabel={label}>
          {label}
        </KiBreadcrumbItem>
      ))}
    </KiBreadcrumb>,
    [trail],
    { onNavigate: route },
  );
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
  await fireEvent(modal(), 'show');
  expect(focus).toHaveBeenLastCalledWith(101);
  expect(hardware).not.toHaveBeenCalled();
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

it('S13 announces Settings alongside current-page status from composed content', async () => {
  function LocationTitle() {
    return <Text>Settings</Text>;
  }
  await renderNavigation(
    <KiBreadcrumb>
      <KiBreadcrumbItem>
        <LocationTitle />
      </KiBreadcrumbItem>
    </KiBreadcrumb>,
    [trail],
  );
  const row = screen.getByText('Settings').parent;
  expect(row).toHaveAccessibleName('Settings');
  expect(row).toHaveAccessibilityValue({ text: 'current page' });
  expect(row?.props.accessibilityLabel).toBeUndefined();
});

it('S13 preserves the explicit name independently of localized current-page status', async () => {
  await renderNavigation(
    <KiBreadcrumbItem
      current
      accessibilityLabel="Account settings"
      currentLabel="Página actual: {label}"
    >
      Settings
    </KiBreadcrumbItem>,
    [trail],
  );
  const row = screen.getByLabelText('Account settings');
  expect(row).toHaveAccessibleName('Account settings');
  expect(row).toHaveAccessibilityValue({ text: 'Página actual' });
});

it('S15 keeps the overflow trigger corner on the extra-small step', async () => {
  await renderNavigation(<KiBreadcrumb maxItems={4}>{items(names)}</KiBreadcrumb>, [trail]);
  expect(styles(action('Show 3 more levels')).borderRadius).toBe(6);
});

it('S8 S13 keeps separators with their levels and emphasizes the current label', async () => {
  await renderNavigation(<KiBreadcrumb>{items(names.slice(0, 3))}</KiBreadcrumb>, [trail]);
  const project = screen.getByRole('link', { name: 'Projects' });
  expect(project.parent?.children).toHaveLength(2);
  expect(
    project.parent?.queryAll(
      (node) => styles(node).width === 6 && styles(node).height === 6 * Math.SQRT2,
    ),
  ).toHaveLength(1);
  expect(styles(screen.getByText('Kimen')).fontWeight).toBe(600);
  expect(styles(screen.getByText('Workspace')).fontWeight).not.toBe(600);
});
