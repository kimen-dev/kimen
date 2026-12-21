// @native:ki-toolbar
// @spec:111-ki-toolbar
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Animated, I18nManager, Platform, Pressable, Text } from 'react-native';
import { KiFab } from '@kimen/react-native/ki-fab';
import { KiDivider } from '@kimen/react-native/ki-divider';
import { themeGroups, themeSelector } from './theme-support.js';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as toolbarTokens } from '@kimen/react-native/theme/onmars/ki-toolbar';
import type { NativeThemeSource } from '@kimen/react-native/theme';

import { layout, material, styles } from './overlay-support.js';
import { toolbarWidths, toolbars } from './navigation-workflows-support.js';
import { first, state } from './support.js';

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

it('S2 S17 docks horizontally and preserves the loaded label of a vertical action', async () => {
  let loadTitle: (() => void) | undefined;
  function ReportLabel() {
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
      loadTitle = () => {
        setLoaded(true);
      };
      return () => {
        loadTitle = undefined;
      };
    }, []);
    return <Text>{loaded ? 'Review quarterly report' : 'Loading report'}</Text>;
  }
  const toolbar = (variant: 'inline' | 'docked') => (
    <KiToolbar
      label="Reports"
      variant={variant}
      orientation="vertical"
      safeAreaInsets={{ bottom: 24, start: 17 }}
      fab={<Text>Reply</Text>}
    >
      <KiButton>
        <ReportLabel />
      </KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar('inline'));
  expect(styles(surface()).flexDirection).toBe('column');
  await act(() => loadTitle?.());
  expect(screen.getByRole('button', { name: 'Review quarterly report' })).toBeOnTheScreen();
  await view.rerender(overlayTheme(toolbar('docked')));
  expect(screen.getByRole('button', { name: 'Review quarterly report' })).toBeOnTheScreen();
  expect(styles(surface()).flexDirection).toBe('row');
  expect(screen.getByTestId('kimen-toolbar-scroll').props.scrollEnabled).toBe(true);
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

it('S7 S11 keeps an uncontrolled Italicize toggle checked when the actions turn vertical', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const toolbar = (orientation: 'horizontal' | 'vertical') => (
    <KiToolbar label="Formatting" orientation={orientation}>
      <KiButton toggle>Italicize</KiButton>
      <KiButton>Undo</KiButton>
    </KiToolbar>
  );
  const toggle = () => screen.getByRole('togglebutton', { name: 'Italicize' });
  const view = await renderOverlay(toolbar('horizontal'));
  await fireEvent.press(toggle());
  expect(state(toggle()).checked).toBe(true);

  await view.rerender(overlayTheme(toolbar('vertical')));
  expect(state(toggle()).checked).toBe(true);
  expect(toggle().props.focusable).toBe(true);
  expect(screen.getByLabelText('Formatting')).toBeOnTheScreen();
  const strip = screen.getByTestId('kimen-toolbar-scroll');
  expect(strip.props).toMatchObject({ horizontal: true, scrollEnabled: false });
  expect(styles({ props: { style: strip.props.contentContainerStyle } }).flexDirection).toBe(
    'column',
  );

  await view.rerender(overlayTheme(toolbar('horizontal')));
  expect(state(toggle()).checked).toBe(true);
  expect(screen.getByTestId('kimen-toolbar-scroll').props.scrollEnabled).toBe(true);
  await fireEvent.press(toggle());
  expect(state(toggle()).checked).toBe(false);
});

it('S11 S13 S16 keeps an RTL toolbar toggle named and guarded through accessibility activation', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const onClick = jest.fn();
  await renderOverlay(
    <KiToolbar label="Formatting">
      <KiIconButton label="Bold" toggle onClick={onClick} />
      <KiButton>Insert link</KiButton>
      <KiButton>Undo</KiButton>
    </KiToolbar>,
  );
  expect(screen.getByLabelText('Formatting', { exact: true })).toBeOnTheScreen();
  const bold = screen.getByRole('togglebutton', { name: 'Bold' });
  await fireEvent(bold, 'accessibilityTap');
  expect(state(bold).checked).toBe(true);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(styles(surface()).direction).toBe('rtl');
  const ordered = surface().queryAll((node) => {
    const role: unknown = node.props.accessibilityRole;
    return role === 'button' || role === 'togglebutton';
  });
  expect(ordered).toHaveLength(3);
  expect(ordered[0]).toHaveAccessibleName('Bold');
  expect(ordered[1]).toHaveAccessibleName('Insert link');
  expect(ordered[2]).toHaveAccessibleName('Undo');
  expect(styles(bold).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(bold).minWidth).toBeGreaterThanOrEqual(44);
});

it('S12 repaints the vibrant foreground and background from the theme', async () => {
  const settings = { theme: material, scheme: 'dark' as const };
  const toolbar = (
    <KiToolbar label="Formatting" tone="vibrant">
      Formatting tools
      <KiButton>Bold</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar, settings);
  const original = styles(surface()).backgroundColor;
  await view.rerender(
    overlayTheme(toolbar, {
      ...settings,
      tokens: { 'ki-toolbar-vibrant-bg': '#000000', 'ki-toolbar-vibrant-fg': '#fafafa' },
    }),
  );
  expect(styles(surface()).backgroundColor).not.toBe(original);
  expect(styles(surface()).backgroundColor).toBe('#000000');
  expect(styles(screen.getByText('Formatting tools')).color).toBe('#fafafa');
});

it('S14 uses the generated edge under increased contrast', async () => {
  const toolbar = (
    <KiToolbar label="Formatting" tone="vibrant">
      <KiButton>Bold</KiButton>
    </KiToolbar>
  );
  const contrast: NativeThemeSource = (settings) =>
    onmars({ ...settings, increasedContrast: true });
  const view = await renderOverlay(toolbar, { scheme: 'light' });
  const original = styles(surface()).borderColor;
  await view.rerender(overlayTheme(toolbar, { theme: contrast, scheme: 'light' }));
  const tokens = toolbarTokens.select({ scheme: 'light', increasedContrast: true });
  expect(styles(surface()).borderColor).toBe(tokens['ki-toolbar-border']);
  expect(styles(surface()).borderColor).not.toBe(original);
});

it('S4 exposes Android overflow disclosure before opening and after dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderOverlay(
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiButton>Italics</KiButton>
      <KiButton>Insert link</KiButton>
    </KiToolbar>,
  );
  await toolbarWidths(118, [44, 44, 44]);
  const trigger = screen.getByRole('button', { name: 'More actions' });
  const expand = { name: 'kimen-expand', label: 'Expand More actions' };
  const collapse = { name: 'kimen-collapse', label: 'Collapse More actions' };
  expect(trigger.props.accessibilityActions).toEqual([expand]);
  await fireEvent(trigger, 'accessibilityAction', { nativeEvent: { actionName: expand.name } });
  expect(screen.getByRole('menuitem', { name: 'Italics' })).toBeOnTheScreen();
  expect(trigger.props.accessibilityActions).toEqual([collapse]);
  await fireEvent(trigger, 'accessibilityAction', { nativeEvent: { actionName: collapse.name } });
  expect(screen.queryByRole('menuitem', { name: 'Italics' })).toBeNull();
  expect(screen.getByRole('button', { name: 'More actions' })).toBe(trigger);
  expect(trigger.props.accessibilityActions).toEqual([expand]);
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

it('S11 keeps an app-owned pressed indicator checked after proxy activation', async () => {
  const onClick = jest.fn();
  const toolbar = (pressed: boolean) => (
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiIconButton label="Italics" pressed={pressed} onClick={onClick} />
      <KiButton>Insert link</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar(true));
  await toolbarWidths(118, [44, 44, 44]);
  await fireEvent.press(screen.getByRole('button', { name: 'More actions' }));
  const row = () => screen.getByRole('checkbox', { name: 'Italics' });
  expect(state(row()).checked).toBe(true);
  await fireEvent(row(), 'accessibilityTap');
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(state(row()).checked).toBe(true);
  await view.rerender(overlayTheme(toolbar(false)));
  expect(state(row()).checked).toBe(false);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it('S4 S10 can hide on scroll after the focused action is removed', async () => {
  const toolbar = (bold: boolean, scrollOffset: number) => (
    <KiToolbar label="Formatting" hideOnScroll scrollOffset={scrollOffset} scrollExtent={100}>
      {bold && <KiButton key="bold">Bold</KiButton>}
      <KiButton key="link">Insert link</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar(true, 0));
  await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'focus');
  await view.rerender(overlayTheme(toolbar(false, 40)));
  expect(bar().props.pointerEvents).toBe('none');
});

it('S4 can hide on scroll after a focused control is replaced under the same key', async () => {
  const toolbar = (bold: boolean, scrollOffset: number) => (
    <KiToolbar label="Formatting" hideOnScroll scrollOffset={scrollOffset} scrollExtent={100}>
      {bold ? <KiButton key="action">Bold</KiButton> : <KiIconButton key="action" label="Undo" />}
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar(true, 0));
  await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'focus');
  await view.rerender(overlayTheme(toolbar(false, 40)));
  expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();
  expect(bar().props.pointerEvents).toBe('none');
  await fireEvent(screen.getByRole('button', { name: 'Undo' }), 'focus');
  await view.rerender(overlayTheme(toolbar(false, 60)));
  expect(bar().props.pointerEvents).toBeUndefined();
});

it('S10 reveals immediately on focus while keeping scroll animations with normal motion', async () => {
  const timing = jest.spyOn(Animated, 'timing').mockImplementation((value, { toValue }) => ({
    start: () => {
      if (value instanceof Animated.Value && toValue === 0) value.setValue(0);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const toolbar = (scrollOffset: number) => (
    <KiToolbar label="Formatting" hideOnScroll scrollOffset={scrollOffset} scrollExtent={100}>
      <KiButton>Bold</KiButton>
    </KiToolbar>
  );
  const view = await renderOverlay(toolbar(0), { motion: true });
  await fireEvent(bar(), 'layout', layout(360, 56));
  await view.rerender(overlayTheme(toolbar(40), { motion: true }));
  expect(timing).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ toValue: 0 }),
  );
  expect(styles(bar()).opacity).toBe(0);
  timing.mockClear();
  await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'focus');
  expect(bar().props.pointerEvents).toBeUndefined();
  expect(styles(bar()).opacity ?? 1).toBe(1);
  expect(styles(bar()).transform ?? [{ translateY: 0 }]).toEqual([{ translateY: 0 }]);
  expect(timing).not.toHaveBeenCalled();
  await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'blur');
  await view.rerender(overlayTheme(toolbar(60), { motion: true }));
  await view.rerender(overlayTheme(toolbar(20), { motion: true }));
  expect(timing).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ toValue: 1 }),
  );
});

it.each(['Italics', 'More actions'])(
  'S4 S10 releases focus when resizing removes %s from the toolbar',
  async (name) => {
    const fromOverflow = name === 'More actions';
    const toolbar = (scrollOffset: number) => (
      <KiToolbar label="Formatting" hideOnScroll scrollOffset={scrollOffset} scrollExtent={100}>
        <KiButton>Bold</KiButton>
        <KiButton>Italics</KiButton>
        <KiButton>Insert link</KiButton>
      </KiToolbar>
    );
    const view = await renderOverlay(toolbar(0));
    await toolbarWidths(fromOverflow ? 118 : 360, [44, 44, 44]);
    await fireEvent(screen.getByRole('button', { name }), 'focus');
    await fireEvent(bar(), 'layout', layout(fromOverflow ? 360 : 118, 56));
    expect(screen.queryByRole('button', { name })).toBeNull();
    await view.rerender(overlayTheme(toolbar(40)));
    expect(bar().props.pointerEvents).toBe('none');
  },
);

it('S3 S4 S10 keeps the toolbar visible while its companion FAB has focus and releases focus on removal', async () => {
  const example = (scrollOffset: number, companion = true) => (
    <KiToolbar
      label="Formatting"
      variant="floating"
      hideOnScroll
      scrollOffset={scrollOffset}
      scrollExtent={100}
      fab={companion ? <KiFab label="Compose" /> : undefined}
    >
      <KiButton>Bold</KiButton>
    </KiToolbar>
  );
  const settings = { groups: themeGroups('onmars', 'ki-button', 'ki-toolbar', 'ki-fab') };
  const view = await renderOverlay(example(0), settings);
  await fireEvent(screen.getByRole('button', { name: 'Compose' }), 'focus');
  await view.rerender(overlayTheme(example(40), settings));
  expect(bar().props.pointerEvents).toBeUndefined();
  await view.rerender(overlayTheme(example(60, false), settings));
  expect(bar().props.pointerEvents).toBe('none');
});

it.each([
  ['onmars', 'rgba(24, 22, 19, 0.1)'],
  ['material3', '#ffffff00'],
] as const)(
  'S1 S14 S20 retains the %s ordinary hairline and gives a divider the row cross axis',
  async (name, border) => {
    const example = (
      <KiToolbar label="Formatting">
        <KiButton>Bold</KiButton>
        <KiDivider testID="divider" orientation="vertical" />
        <KiButton>Italic</KiButton>
      </KiToolbar>
    );
    await renderOverlay(example, {
      theme: themeSelector(name),
      groups: themeGroups(name, 'ki-button', 'ki-toolbar', 'ki-divider'),
      scheme: 'light',
    });
    expect(styles(surface()).borderColor).toBe(border);
    expect(
      styles(
        first(
          [screen.getByTestId('divider', { includeHiddenElements: true }).parent].filter(
            (node) => node !== null,
          ),
        ),
      ),
    ).toMatchObject({ alignSelf: 'stretch', flexDirection: 'row' });
  },
);
