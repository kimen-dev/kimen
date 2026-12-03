// @spec:009-ki-card
// @native:ki-card
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { Platform, Pressable, Text } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiCard } from '@kimen/react-native/ki-card';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { KiLink } from '@kimen/react-native/ki-link';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialCard } from '@kimen/react-native/theme/material3/ki-card';
import { first, hosts, renderThemed, state, styles, themed } from './support.js';

const theme = { groups: [tokens, link] };
const surface = () => first(hosts('View'));

it.each(['loading', 'disabled'] as const)(
  'S15 keeps one-dp edge taps inside an Android %s control with an overridden zero token',
  async (mode) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const parentAction = jest.fn();
    const controlAction = jest.fn();
    await renderThemed(
      <Pressable testID="parent" onPress={parentAction}>
        <KiIconButton
          label="Archive"
          size="xs"
          loading={mode === 'loading'}
          disabled={mode === 'disabled'}
          onClick={controlAction}
        />
      </Pressable>,
      {
        groups: [button, spinner, iconButton],
        tokens: { 'ki-layout-spacing-zero': 8 },
      },
    );
    const parent = screen.getByTestId('parent');
    const control = screen.getByRole('button', { name: 'Archive' });
    const hitArea = first(
      control.queryAll((node) => node.parent === control && node.props.collapsable === false),
    );
    expect(styles(hitArea).position).toBe('absolute');
    const { minWidth, minHeight } = styles(control);
    const width = Number(minWidth);
    const height = Number(minHeight);
    expect([width, height]).toEqual([44, 44]);
    const { inset, top, right, bottom, left } = styles(hitArea);
    const minX = Number(left ?? inset);
    const maxX = width - Number(right ?? inset);
    const minY = Number(top ?? inset);
    const maxY = height - Number(bottom ?? inset);
    const edgePoints = [
      [1, height / 2],
      [width - 1, height / 2],
      [width / 2, 1],
      [width / 2, height - 1],
    ] as const;
    const user = userEvent.setup();
    const misses = [];
    for (const [x, y] of edgePoints) {
      // Jest has no native hit test. At these points the centered XS paint does
      // not cover the edge, so resolve the target using the transparent fill.
      const covered = x >= minX && x < maxX && y >= minY && y < maxY;
      if (!covered) misses.push([x, y]);
      await user.press(covered ? hitArea : state(control).disabled ? parent : control);
    }
    expect([parentAction.mock.calls.length, controlAction.mock.calls.length]).toEqual([0, 0]);
    expect(misses).toEqual([]);
  },
);

it('S15 isolates a tap on the text of a disabled footer button', async () => {
  const open = jest.fn();
  const archive = jest.fn();
  await renderThemed(
    <KiCard
      interactive
      header="Open project"
      onKiActivate={open}
      footer={
        <KiButton disabled onClick={archive}>
          Archive
        </KiButton>
      }
    />,
    { groups: [tokens, button, spinner] },
  );
  const target = screen.getByRole('button', { name: 'Archive' });
  expect(target).toBeDisabled();
  expect(target.props.focusable).toBe(false);
  await userEvent.setup().press(screen.getByText('Archive'));
  expect(open).not.toHaveBeenCalled();
  expect(archive).not.toHaveBeenCalled();
  expect(target.props.accessibilityRespondsToUserInteraction).toBe(false);
  const hitArea = first(target.queryAll((node) => node.props.collapsable === false));
  expect(styles(hitArea)).toMatchObject({ position: 'absolute', inset: 0 });
  await userEvent.setup().press(hitArea);
  expect(open).not.toHaveBeenCalled();
  expect(archive).not.toHaveBeenCalled();
  const paint = () =>
    target.queryAll((node) => styles(node).backgroundColor !== undefined).map(styles);
  const resting = paint();
  await fireEvent(target, 'pressIn');
  expect(paint()).toEqual(resting);
  await fireEvent(target, 'pressOut');
});

it('S1 S2 S3 S4 S5 presents regions in source order without a passive focus stop', async () => {
  const view = await renderThemed(
    <KiCard media="Illustration" header="Header" footer="Footer">
      {0} detail
    </KiCard>,
    theme,
  );
  expect(
    hosts('Text').map(({ children }) =>
      children.filter((child) => typeof child === 'string').join(''),
    ),
  ).toEqual(['Illustration', 'Header', '0 detail', 'Footer']);
  expect(surface().props).toMatchObject({ focusable: false, accessible: false });
  const appearance = styles(surface());
  await view.rerender(themed(<KiCard variant={'unknown' as never}>Body</KiCard>, theme));
  expect(styles(surface()).backgroundColor).toBe(appearance.backgroundColor);
  expect(hosts('Text')).toHaveLength(1);
  expect(screen.queryByRole('button')).toBeNull();
});

it('S6 S7 S9 repaints the card with the new scheme and variant immediately', async () => {
  const view = await renderThemed(<KiCard>Body</KiCard>, theme);
  const original = styles(surface()).backgroundColor;
  await view.rerender(
    themed(<KiCard variant="filled">Body</KiCard>, {
      theme: (settings) => material({ ...settings, reducedMotion: true }),
      scheme: 'dark',
      groups: [materialCard],
    }),
  );
  expect(styles(surface()).backgroundColor).not.toBe(original);
  expect(styles(surface()).backgroundColor).toBe(
    materialCard.select({ scheme: 'dark' })['ki-card-filled-bg'],
  );
});

it('S8 S10 S11 S12 S13 S15 preserves the authored link and a separate footer activation', async () => {
  const route = jest.fn();
  const footer = jest.fn();
  const generated = jest.fn();
  await renderThemed(
    <KiCard
      interactive
      href="/override"
      onKiActivate={generated}
      header={<KiLink href="/project">Project</KiLink>}
      footer={
        <Pressable accessibilityRole="button" onPress={footer}>
          <Text>Archive</Text>
        </Pressable>
      }
    >
      Details
    </KiCard>,
    { ...theme, onNavigate: route },
  );
  const link = screen.getByRole('link', { name: 'Project' });
  expect(link.props.focusable).toBe(true);
  await fireEvent(link, 'accessibilityTap');
  expect(route).toHaveBeenCalledWith('/project');
  await userEvent.setup().press(screen.getByRole('button', { name: 'Archive' }));
  expect(footer).toHaveBeenCalledTimes(1);
  expect(generated).not.toHaveBeenCalled();
  expect(route).toHaveBeenCalledTimes(1);
});

it('S10 S13 delegates a passive surface hit to the authored link and preserves its theme treatment', async () => {
  const route = jest.fn();
  const onClick = jest.fn();
  await renderThemed(
    <KiCard
      href="/ignored"
      header={
        <KiLink href="/project" onClick={onClick}>
          Project
        </KiLink>
      }
    >
      <Text>Details</Text>
    </KiCard>,
    { ...theme, onNavigate: route },
  );
  expect(screen.getAllByRole('link')).toHaveLength(1);
  const title = screen.getByText('Project');
  expect(styles(title).color).toBe(link.select({})['ki-link-fg']);
  expect(surface().props).toMatchObject({ accessible: false, focusable: false });
  await userEvent.setup().press(screen.getByText('Details'));
  expect(route.mock.calls).toEqual([['/project']]);
  expect(onClick).toHaveBeenCalledTimes(1);
});
