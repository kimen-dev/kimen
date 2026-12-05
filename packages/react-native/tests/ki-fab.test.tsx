// @native:ki-fab
// @spec:104-ki-fab
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { LayoutAnimation, Linking, Text } from 'react-native';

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
  });
  const absolute = hosts('View').find((view) => styles(view).position === 'absolute');
  expect(absolute && styles(absolute)).toMatchObject({ direction: 'rtl', end: expect.any(Number) });
  expect(absolute && styles(absolute).bottom).toBeGreaterThan(20);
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

it.each(['ltr', 'rtl'] as const)(
  'S6 S12 uses the explicit bottom inset and keeps the host end inset in %s',
  async (direction) => {
    await renderOverlay(<KiFab label="Compose" position="fixed" bottomInset={20} />, {
      direction,
      safeAreaInsets: { top: 0, bottom: 34, start: 5, end: 44 },
    });
    const positioned = styles(
      first(hosts('View').filter((view) => styles(view).position === 'absolute')),
    );
    const offset = Number(fabBase.select({})['ki-fab-offset']);
    expect(positioned).toMatchObject({ direction, position: 'absolute', end: offset });
    expect(Number(positioned.end) + Number(positioned.paddingEnd ?? 0)).toBe(offset + 44);
    expect(Number(positioned.bottom) + Number(positioned.paddingBottom ?? 0)).toBe(offset + 20);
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
