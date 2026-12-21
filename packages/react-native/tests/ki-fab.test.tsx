// @native:ki-fab
// @spec:104-ki-fab
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { DeviceInfo, Dimensions, LayoutAnimation, Linking, Platform, Text } from 'react-native';

import { formContrast } from '../src/form-contrast.js';
import { themeProfiles, themeSelector } from './theme-support.js';
import { KiFab } from '@kimen/react-native/ki-fab';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, material, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-fab');

it('S1 S2 S3 S7 S9 S14 S19 S20 exposes a name and a 56 dp target for every authored size', async () => {
  const author = jest.fn();
  const view = await renderOverlay(
    <KiFab label="Compose" icon={<Text>+</Text>} onClick={author} />,
  );
  expect(screen.getByText('+', { includeHiddenElements: true })).toBeOnTheScreen();
  await fireEvent(action('Compose'), 'accessibilityTap');
  expect(author).toHaveBeenCalledTimes(1);
  const base = fabBase.select({ scheme: 'light', density: 'compact' });
  const corners = [base['ki-fab-radius'], base['ki-fab-lg-radius'], base['ki-fab-xl-radius']];
  const actual: unknown[] = [];
  for (const size of ['md', 'lg', 'xl'] as const) {
    await view.rerender(
      overlayTheme(<KiFab size={size} label="Compose" />, { density: 'compact' }),
    );
    expect(styles(action('Compose')).minHeight).toBeGreaterThanOrEqual(56);
    actual.push(styles(action('Compose')).borderRadius);
  }
  expect(actual).toEqual(corners);
  await view.rerender(overlayTheme(<KiFab size="xl" label="Compose" />, { theme: material }));
  expect(styles(action('Compose')).borderRadius).not.toBe(corners.at(-1));
});

it('S4 S5 S13 S15 compacts in the scroll direction and restores the label without remounting', async () => {
  const animate = jest.spyOn(LayoutAnimation, 'configureNext');
  try {
    const fab = (offset: number, collapse = true) => (
      <KiFab label="Compose" extended scrollOffset={offset} collapseOnScroll={collapse} />
    );
    const view = await renderOverlay(fab(0));
    expect(screen.getByText('Compose')).toBeOnTheScreen();
    await view.rerender(overlayTheme(fab(50)));
    expect(screen.queryByText('Compose')).toBeNull();
    expect(action('Compose')).toBeOnTheScreen();
    await view.rerender(overlayTheme(fab(30)));
    expect(screen.getByText('Compose')).toBeOnTheScreen();
    await view.rerender(overlayTheme(fab(50)));
    await view.rerender(overlayTheme(fab(50, false)));
    expect(screen.getByText('Compose')).toBeOnTheScreen();
    expect(animate).not.toHaveBeenCalled();
  } finally {
    animate.mockRestore();
  }
});

it('S6 S10 S11 S12 S16 S18 S21 S23 keeps a logical fixed edge and token-backed control paint', async () => {
  await renderOverlay(<KiFab label="Compose" position="fixed" bottomInset={20} />, {
    direction: 'rtl',
    increasedContrast: true,
    safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 },
  });
  const frame = fixedArea();
  expect(styles(frame)).toMatchObject({ direction: 'rtl', paddingBottom: 20 });
  expect(styles(fixedOffset()).marginBottom).toBeGreaterThan(0);
  expect(styles(action('Compose')).backgroundColor).toBeDefined();
  await fireEvent(action('Compose'), 'focus');
  expect(hosts('View').some((view) => styles(view).borderWidth !== undefined)).toBe(true);
});

it('S8 S25 S26 S27 S28 routes one safe activation and preserves the accessible link name', async () => {
  const route = jest.fn();
  const external = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  try {
    const click = jest.fn();
    const view = await renderOverlay(<KiFab href="/drafts" label="Drafts" onClick={click} />, {
      onNavigate: route,
    });
    await fireEvent(screen.getByRole('link', { name: 'Drafts' }), 'accessibilityTap');
    expect(route).toHaveBeenCalledWith('/drafts');
    expect(click).toHaveBeenCalledTimes(1);
    await view.rerender(
      overlayTheme(<KiFab href="javascript:alert(1)" label="Drafts" />, { onNavigate: route }),
    );
    await fireEvent.press(screen.getByRole('link', { name: 'Drafts' }));
    expect(route).toHaveBeenCalledTimes(1);
    expect(external).not.toHaveBeenCalled();
  } finally {
    external.mockRestore();
  }
});

function fixedOffset() {
  return first([action('Compose').parent].filter((node) => node !== null));
}

function fixedArea() {
  return first([fixedOffset().parent].filter((node) => node !== null));
}

it.each(['ltr', 'rtl'] as const)(
  'S6 S12 uses the explicit bottom inset and keeps the host end inset in %s',
  async (direction) => {
    await renderOverlay(<KiFab label="Compose" position="fixed" bottomInset={20} />, {
      direction,
      tokens: { 'ki-layout-spacing-zero': 5 },
      safeAreaInsets: { top: 0, bottom: 34, start: 5, end: 44 },
    });
    const positioned = styles(fixedArea());
    const margin = styles(fixedOffset());
    const offset = Number(fabBase.select({})['ki-fab-offset']);
    expect(positioned).toMatchObject({ direction, position: 'absolute' });
    expect(Number(margin.marginEnd) + Number(positioned.paddingEnd)).toBe(offset + 44);
    expect(Number(margin.marginBottom) + Number(positioned.paddingBottom)).toBe(offset + 20);
  },
);

it('S6 S12 reserves Android edge-to-edge system clearance without a host snapshot', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({
    ...DeviceInfo.getConstants(),
    isEdgeToEdge: true,
  });
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 600, height: 320, scale: 1, fontScale: 1 });
  await renderOverlay(<KiFab label="Compose" position="fixed" />);
  const position = styles(fixedArea());
  expect(position).toMatchObject({ paddingStart: 48, paddingEnd: 48, paddingBottom: 48 });
  const offset = Number(fabBase.select({})['ki-fab-offset']);
  expect(Number(styles(fixedOffset()).marginBottom) + Number(position.paddingBottom)).toBe(
    offset + 48,
  );
});

it.each(['ltr', 'rtl'] as const)(
  'S6 S12 keeps native iOS clearance with an explicit minimum bottom inset in %s',
  async (direction) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const fab = <KiFab label="Compose" position="fixed" bottomInset={20} />;
    const view = await renderOverlay(fab, { direction });
    const control = action('Compose');
    const area = fixedArea();
    const offset = Number(fabBase.select({})['ki-fab-offset']);
    const nativeArea = first([area.parent].filter((node) => node !== null));
    expect(nativeArea.type).toBe('SafeAreaView');
    expect(styles(nativeArea).bottom).toBe(20);
    expect(styles(area)).toMatchObject({ direction, flex: 1 });
    expect(styles(fixedOffset())).toMatchObject({ marginEnd: offset, marginBottom: offset });

    const safeAreaInsets = { top: 24, bottom: 48, start: 5, end: 9 };
    await view.rerender(overlayTheme(fab, { direction, safeAreaInsets }));
    expect(action('Compose')).toBe(control);
    expect(fixedArea()).toBe(area);
    expect(styles(area)).toMatchObject({ paddingStart: 5, paddingEnd: 9, paddingBottom: 20 });

    await view.rerender(overlayTheme(fab, { direction }));
    expect(action('Compose')).toBe(control);
    expect(fixedArea()).toBe(area);
    expect(area.parent).toBe(nativeArea);
    expect(styles(nativeArea).bottom).toBe(20);
    expect(styles(area)).toMatchObject({ direction, flex: 1 });
    expect(styles(area).paddingBottom).toBeUndefined();
  },
);

it('S17 S21 S22 S24 uses the hover fill, layer and elevation of each FAB variant', async () => {
  const view = await renderOverlay(<KiFab label="Compose" />);
  const base = fabBase.select({});
  for (const variant of ['secondary', 'primary', 'surface'] as const) {
    await view.rerender(overlayTheme(<KiFab label="Compose" variant={variant} />));
    const control = action('Compose');
    const rest = styles(control);
    const prefix = variant === 'secondary' ? 'ki-fab' : (`ki-fab-${variant}` as const);
    await fireEvent(control, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
    expect(styles(control).boxShadow).toEqual(base['ki-fab-hover-shadow']);
    expect(styles(control).backgroundColor).toBe(base[`${prefix}-hover-bg`]);
    expect(
      control.queryAll((node) => styles(node).backgroundColor === base[`${prefix}-hover-overlay`])
        .length,
    ).toBeGreaterThan(0);
    await fireEvent(control, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
    expect(styles(control)).toEqual(rest);
  }
  await view.rerender(
    overlayTheme(<KiFab label="Compose" />, {
      tokens: { 'ki-fab-hover-bg': '#224455', 'ki-fab-hover-overlay': '#446688' },
    }),
  );
  await fireEvent(action('Compose'), 'pointerEnterCapture', {
    nativeEvent: { pointerType: 'mouse' },
  });
  expect(styles(action('Compose')).backgroundColor).toBe('#224455');
  expect(
    action('Compose').queryAll((node) => styles(node).backgroundColor === '#446688').length,
  ).toBeGreaterThan(0);
});

it.each(themeProfiles.filter((profile) => profile.increasedContrast))(
  'S16 gives the tinted FAB a visible boundary in $name $scheme',
  async ({ name, scheme }) => {
    const theme = themeSelector(name);
    const settings = { theme, scheme, increasedContrast: false };
    const example = <KiFab label="Compose" variant="secondary" />;
    const view = await renderOverlay(example, settings);
    expect(styles(action('Compose')).borderColor).toBeUndefined();
    await view.rerender(overlayTheme(example, { ...settings, increasedContrast: true }));
    const { borderColor, borderWidth, backgroundColor } = styles(action('Compose'));
    const { tokens } = theme({ scheme, increasedContrast: true });
    const surface = tokens['ki-surface-s0'];
    expect(
      formContrast(String(borderColor), tokens['ki-surface-s1'], surface),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      formContrast(String(borderColor), String(backgroundColor), surface),
    ).toBeGreaterThanOrEqual(4.5);
    expect(borderWidth).toBeGreaterThan(0);
    await view.rerender(overlayTheme(example, settings));
    expect(styles(action('Compose')).borderColor).toBeUndefined();
  },
);
