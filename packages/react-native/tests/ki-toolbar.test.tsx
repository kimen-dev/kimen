// @native:ki-toolbar
// @spec:111-ki-toolbar
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform, Pressable, Text } from 'react-native';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';

import { layout, material, styles } from './overlay-support.js';
import { toolbarWidths, toolbars } from './navigation-workflows-support.js';
import { state } from './support.js';

const { renderOverlay, overlayTheme } = toolbars;
const surface = () => screen.getByTestId('kimen-toolbar-surface');
const bar = () => screen.getByTestId('kimen-toolbar-layout');
const actions = () => screen.getAllByRole('button');

it('S1 S3 S20 pairs a raised horizontal toolbar with an independent FAB', async () => {
  const fab = <Pressable accessibilityRole="button" accessibilityLabel="Reply" />;
  const group = (variant: 'inline' | 'floating') => (
    <KiToolbar label="Formatting" variant={variant} fab={fab}>
      <KiButton>Bold</KiButton>
      <KiButton>Insert link</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(group('floating'));
  expect(styles(surface()).flexDirection).toBe('row');
  expect(actions()).toHaveLength(3);
  expect(surface().queryAll((node) => node.props.accessibilityLabel === 'Reply')).toHaveLength(0);
  const corners = styles(surface()).borderRadius;
  const edge = styles(surface()).borderColor;
  expect(styles(surface()).boxShadow).toBeDefined();
  await view.rerender(overlayTheme(group('inline')));
  expect(styles(surface())).toMatchObject({ borderRadius: corners, borderColor: edge });
  expect(styles(surface()).boxShadow).toBeUndefined();
});

it('S2 S17 docks horizontally with the host safe area and leaves the FAB out', async () => {
  await renderOverlay(
    <KiToolbar
      label="Formatting"
      variant="docked"
      orientation="vertical"
      safeAreaInsets={{ bottom: 24, start: 17 }}
      fab={<Text>Reply</Text>}
    >
      <KiButton>Bold</KiButton>
    </KiToolbar>,
  );
  expect(styles(surface()).flexDirection).toBe('row');
  expect(Number(styles(surface()).paddingBottom)).toBeGreaterThanOrEqual(24);
  expect(Number(styles(surface()).paddingStart)).toBeGreaterThan(17);
  expect(screen.queryByText('Reply')).toBeNull();
});

it('S4 S5 S10 S15 hides on host scroll and reveals on focus without animation under reduced motion', async () => {
  const viewFor = (scrollOffset: number) => (
    <KiToolbar label="Formatting" hideOnScroll scrollOffset={scrollOffset} scrollExtent={100}>
      <KiButton>Bold</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(viewFor(0));
  await view.rerender(overlayTheme(viewFor(40)));
  expect(bar().props.pointerEvents).toBe('none');
  expect(styles(bar()).transform).toBeUndefined();
  await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'focus');
  expect(bar().props.pointerEvents).toBeUndefined();
  await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'blur');
  await view.rerender(overlayTheme(viewFor(60)));
  expect(bar().props.pointerEvents).toBe('none');
  await view.rerender(overlayTheme(viewFor(30)));
  expect(bar().props.pointerEvents).toBeUndefined();
});

it('S6 S7 S8 S9 S18 S19 exposes each action in its own reading stop in a vertical inline group', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const viewFor = (disabled?: boolean) => (
    <KiToolbar label="Zoom" variant="inline" orientation="vertical">
      <KiButton {...(disabled === undefined ? {} : { disabled })}>Zoom in</KiButton>
      <KiButton>Zoom out</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(viewFor());
  expect(styles(surface()).flexDirection).toBe('column');
  expect(screen.getByLabelText('Zoom').props.accessible).toBe(false);
  expect(actions().map((button) => button.props.focusable)).toEqual([true, true]);
  await view.rerender(overlayTheme(viewFor(true)));
  expect(actions().map((button) => button.props.focusable)).toEqual([true]);
  const disabled = surface().queryAll((node) => state(node).disabled === true);
  expect(
    disabled.some((node) => node.props.accessible === false && node.props.focusable === false),
  ).toBe(true);
});

it('S11 S13 S16 keeps an RTL toolbar toggle named and guarded through accessibility activation', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const onClick = jest.fn();
  await renderOverlay(
    <KiToolbar label="Formatting">
      <KiIconButton label="Bold" toggle onClick={onClick} />
      <KiButton>Insert link</KiButton>
    </KiToolbar>,
  );
  expect(screen.getByLabelText('Formatting', { exact: true })).toBeOnTheScreen();
  const bold = screen.getByRole('togglebutton', { name: 'Bold' });
  await fireEvent(bold, 'accessibilityTap');
  expect(state(bold).checked).toBe(true);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(styles(surface()).direction).toBe('rtl');
  expect(styles(bold).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(bold).minWidth).toBeGreaterThanOrEqual(44);
});

it('S12 S14 repaints the vibrant surface and its edge when theme tokens change', async () => {
  const settings = { theme: material, scheme: 'dark' as const };
  const toolbar = (
    <KiToolbar label="Formatting" tone="vibrant">
      <KiButton>Bold</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar, settings);
  const original = styles(surface()).backgroundColor;
  await view.rerender(
    overlayTheme(toolbar, {
      ...settings,
      tokens: { 'ki-toolbar-vibrant-bg': '#000000', 'ki-toolbar-border': '#fafafa' },
    }),
  );
  expect(styles(surface()).backgroundColor).not.toBe(original);
  expect(styles(surface())).toMatchObject({ backgroundColor: '#000000', borderColor: '#fafafa' });
});

it('retains the original toggle and callback when moving an action out of the menu', async () => {
  const onClick = jest.fn();
  await renderOverlay(
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiButton toggle onClick={onClick}>
        Italics
      </KiButton>
      <KiButton>Insert link</KiButton>
    </KiToolbar>,
  );
  await toolbarWidths(118, [44, 44, 44]);
  await fireEvent.press(screen.getByRole('button', { name: 'More actions' }));
  const overflow = screen.getByRole('checkbox', { name: 'Italics' });
  await fireEvent(overflow, 'accessibilityTap');
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(state(overflow).checked).toBe(true);
  await fireEvent(bar(), 'layout', layout(360, 56));
  expect(state(screen.getByRole('togglebutton', { name: 'Italics' })).checked).toBe(true);
});
