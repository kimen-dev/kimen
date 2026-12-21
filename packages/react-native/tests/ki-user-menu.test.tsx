// @native:ki-user-menu
// @spec:197-ki-user-menu
import { formComposite, formContrast } from '../src/form-contrast.js';
import { themeSelector } from './theme-support.js';
import { expect, it, jest } from '@jest/globals';
import type { ReactNode } from 'react';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Dimensions, Platform, Text, View } from 'react-native';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { KiUserMenu } from '@kimen/react-native/ki-user-menu';
import { accounts } from './navigation-workflows-support.js';
import {
  action,
  layout,
  material,
  measureFrames,
  mockScreenReaderTarget,
  modal,
  styles,
} from './overlay-support.js';
import { first, hosts, state } from './support.js';

const { renderOverlay, overlayTheme } = accounts;
const profile = () => action('Account: Mars Gotta, MG');
const row = (name: string) => screen.getByRole('menuitem', { name });

it.each(['', '   '])(
  'S1 S9 uses the trigger name for a blank panel label %j',
  async (menuLabel) => {
    const name = 'Account: Studio Operator, SO';
    await renderOverlay(<KiUserMenu name="Studio Operator" menuLabel={menuLabel} />);
    await fireEvent.press(action(name));
    expect(screen.getByTestId('kimen-composite-sheet')).toHaveProp('accessibilityLabel', name);
  },
);

it('S1 S7 opens the account identity and puts plain actions before sign out', async () => {
  await renderOverlay(
    <KiUserMenu name="Mars Gotta" email="mars@example.test" workspace="Studio">
      <View>
        <Text>Ignored</Text>
      </View>
      <KiMenuItem value="settings">Settings</KiMenuItem>
      <KiMenuItem value="checked" type="checkbox">
        Ignored
      </KiMenuItem>
    </KiUserMenu>,
  );
  expect(state(profile()).expanded).toBe(false);
  await fireEvent(profile(), 'accessibilityTap');
  expect(screen.getByText('Mars Gotta')).toBeOnTheScreen();
  expect(screen.getByText('mars@example.test')).toBeOnTheScreen();
  expect(screen.queryByText('Ignored')).toBeNull();
  expect(screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel)).toEqual([
    'Studio',
    'Settings',
    'Sign out',
  ]);
});

it('S1 falls back to initials when the portrait URL uses a refused scheme', async () => {
  const view = await renderOverlay(
    <KiUserMenu name="Mars Gotta" avatarSrc="custom://portrait.png" />,
  );
  expect(profile()).toBeOnTheScreen();
  expect(hosts('Image')).toHaveLength(0);

  const uri = 'https://example.test/portrait.png';
  await view.rerender(overlayTheme(<KiUserMenu name="Mars Gotta" avatarSrc={uri} />));
  expect(first(hosts('Image')).props.source).toEqual({ uri });
});

it('S2 S6 reports workspace and sign out once through native activation', async () => {
  const onKiSelect = jest.fn();
  await renderOverlay(<KiUserMenu name="Mars Gotta" workspace="Studio" onKiSelect={onKiSelect} />);
  await fireEvent.press(profile());
  await fireEvent(row('Studio'), 'accessibilityTap');
  expect(onKiSelect).toHaveBeenNthCalledWith(1, { value: 'workspace' });
  expect(state(profile()).expanded).toBe(false);
  await fireEvent.press(profile());
  await fireEvent.press(row('Sign out'));
  expect(onKiSelect).toHaveBeenNthCalledWith(2, { value: 'sign-out' });
  expect(onKiSelect).toHaveBeenCalledTimes(2);
});

it('S3 reports the choice and exposes its exclusive checked state on the next opening', async () => {
  const onKiSelect = jest.fn();
  const view = await renderOverlay(
    <KiUserMenu name="Mars Gotta" theme="system" onKiSelect={onKiSelect} />,
  );
  await fireEvent.press(profile());
  const dark = screen.getByRole('radio', { name: 'Dark' });
  expect(screen.getByText('Theme')).toBeOnTheScreen();
  await fireEvent(dark, 'accessibilityTap');
  expect(state(profile()).expanded).toBe(false);
  await fireEvent.press(profile());
  expect(state(screen.getByRole('radio', { name: 'Dark' })).checked).toBe(true);
  expect(state(screen.getByRole('radio', { name: 'System' })).checked).toBe(false);
  await fireEvent.press(screen.getByRole('radio', { name: 'Dark' }));
  expect(onKiSelect).toHaveBeenCalledTimes(1);
  expect(onKiSelect).toHaveBeenCalledWith({ value: 'dark' });
  await view.rerender(
    overlayTheme(<KiUserMenu name="Mars Gotta" theme="light" onKiSelect={onKiSelect} />),
  );
  await fireEvent.press(profile());
  expect(state(screen.getByRole('radio', { name: 'Light' })).checked).toBe(true);
  expect(onKiSelect).toHaveBeenCalledTimes(1);
});

it('S4 restores the avatar on platform dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const target = mockScreenReaderTarget('Account: Mars Gotta, MG');
  try {
    await renderOverlay(<KiUserMenu name="Mars Gotta" />);
    await fireEvent.press(profile());
    await fireEvent(modal(), 'show');
    const onDismiss = modal().props.onDismiss as () => void;
    await fireEvent.press(action('Close'));
    onDismiss();
    expect(state(profile()).expanded).toBe(false);
    expect(target.focus).toHaveBeenLastCalledWith(target.nativeTag);
  } finally {
    target.restore();
  }
});

it('S4 exposes Android account disclosure before opening and after dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderOverlay(<KiUserMenu name="Avery Lane" />);
  const trigger = action('Account: Avery Lane, AL');
  const expand = { name: 'kimen-expand', label: 'Expand Account: Avery Lane, AL' };
  expect(trigger.props.accessibilityActions).toEqual([expand]);
  await fireEvent(trigger, 'accessibilityAction', { nativeEvent: { actionName: expand.name } });
  expect(row('Sign out')).toBeOnTheScreen();
  expect(trigger.props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Collapse Account: Avery Lane, AL' },
  ]);
  await fireEvent(modal(), 'requestClose');
  expect(screen.queryByRole('menuitem', { name: 'Sign out' })).toBeNull();
  expect(action('Account: Avery Lane, AL')).toBe(trigger);
  expect(trigger.props.accessibilityActions).toEqual([expand]);
});

it('S5 takes its background from the account panel token', async () => {
  await renderOverlay(<KiUserMenu name="Mars Gotta" open />, {
    theme: material,
    scheme: 'dark',
    tokens: { 'ki-user-menu-panel-bg': '#112233' },
  });
  const panel = screen.getByTestId('kimen-composite-sheet');
  expect(styles(panel).backgroundColor).toBe('#112233');
  expect(screen.getByText('Mars Gotta').props.allowFontScaling).not.toBe(false);
});

it('S8 S9 S10 leaves initial focus to the OS and enters the first action after a committed opening', async () => {
  const hardware = jest
    .spyOn((View as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  const target = mockScreenReaderTarget('Settings');
  measureFrames().mockImplementation((callback) => {
    callback(10, 10, 44, 44);
  });
  const viewFor = (open?: boolean, later = false) => (
    <View>
      <Text>{later ? 'Moved' : 'Before'}</Text>
      <KiUserMenu name="Mars Gotta" {...(open === undefined ? {} : { open })}>
        <KiMenuItem disabled value="unavailable">
          Unavailable
        </KiMenuItem>
        <KiMenuItem value="settings">Settings</KiMenuItem>
      </KiUserMenu>
    </View>
  );
  try {
    const view = await renderOverlay(viewFor(true));
    await fireEvent(screen.getByTestId('kimen-composite-sheet'), 'layout', layout(320, 75));
    await fireEvent(modal(), 'show');
    expect(target.focus).not.toHaveBeenCalled();
    await view.rerender(overlayTheme(viewFor(false)));
    await view.rerender(overlayTheme(viewFor(true, true)));
    await fireEvent(screen.getByTestId('kimen-composite-sheet'), 'layout', layout(320, 75));
    await fireEvent(modal(), 'show');
    expect(target.focus).toHaveBeenCalledWith(target.nativeTag);
    expect(hardware).not.toHaveBeenCalled();
    expect(screen.getByText('Moved')).toBeOnTheScreen();
  } finally {
    target.restore();
  }
});

it('distinguishes an omitted open prop from an explicit reset on the same instance', async () => {
  const view = await renderOverlay(<KiUserMenu name="Mars Gotta" />);
  await fireEvent.press(profile());
  await view.rerender(overlayTheme(<KiUserMenu name="Mars Gotta" open={false} />));
  expect(state(profile()).expanded).toBe(false);
});

it('S10 anchors to the moved profile and clamps to the current safe area', async () => {
  const measure = measureFrames().mockImplementation(function (
    this: Parameters<typeof styles>[0],
    callback,
  ) {
    if (styles(this).alignSelf === 'flex-start') callback(10, 10, 44, 44);
    else callback(0, 0, 320, 300);
  });
  const account = (open: boolean, top: number) => (
    <View style={{ paddingTop: top }}>
      <KiUserMenu name="Mars Gotta" open={open} workspace="Studio" />
    </View>
  );
  const view = await renderOverlay(account(false, 0));
  expect(state(profile()).expanded).toBe(false);
  await view.rerender(overlayTheme(account(true, 90)));
  const panel = screen.getByTestId('kimen-composite-sheet');
  const viewport = panel.parent;
  const anchor = profile().parent;
  if (!viewport || !anchor) throw new Error('Expected profile and safe-area frames');
  measure.mockImplementationOnce((callback) => {
    callback(170, 95, 44, 44);
  });
  await fireEvent(anchor, 'layout', layout(44, 44));
  await fireEvent(panel, 'layout', layout(320, 75));
  await fireEvent(viewport, 'layout', layout(205, 165));
  expect(styles(panel)).toMatchObject({ width: 205, maxWidth: 205, maxHeight: 165, start: 0 });
  expect(Number(styles(panel).top)).toBeLessThan(95);
  measure.mockImplementationOnce((callback) => {
    callback(15, 20, 205, 165);
  });
  await fireEvent(viewport, 'layout', layout(205, 165));
  expect(styles(panel)).toMatchObject({ width: 205, maxWidth: 205, maxHeight: 165, start: 0 });
});

it('S10 commits the moved anchor placement before entry focus on modal show', async () => {
  const target = mockScreenReaderTarget('Settings');
  const measure = measureFrames().mockImplementation(function (
    this: Parameters<typeof styles>[0],
    callback,
  ) {
    if (styles(this).alignSelf === 'flex-start') callback(305, 10, 44, 44);
    else callback(0, 0, 500, 300);
  });
  const account = (left: number) => (
    <View style={{ paddingStart: left }}>
      <KiUserMenu name="Mars Gotta">
        <KiMenuItem value="settings">Settings</KiMenuItem>
      </KiUserMenu>
    </View>
  );
  const panel = () => screen.getByTestId('kimen-composite-sheet');
  try {
    const view = await renderOverlay(account(305));
    await fireEvent.press(profile());
    const viewport = panel().parent;
    if (!viewport) throw new Error('Expected the safe viewport');
    await fireEvent(viewport, 'layout', layout(500, 300));
    await fireEvent(panel(), 'layout', layout(320, 75));
    expect(styles(panel()).start).toBe(29);
    await view.rerender(overlayTheme(account(390)));
    expect(styles(panel()).start).toBe(29);
    let finishMeasurement: (() => void) | undefined;
    measure.mockImplementationOnce((callback) => {
      finishMeasurement = () => {
        callback(390, 10, 44, 44);
      };
    });
    const positionsAtFocus: unknown[] = [];
    target.focus.mockImplementation(() => {
      positionsAtFocus.push(styles(panel()).start);
    });
    await fireEvent(modal(), 'show');
    expect(target.focus).not.toHaveBeenCalled();
    expect(finishMeasurement).toBeDefined();
    await act(() => finishMeasurement?.());
    expect(styles(panel()).start).toBe(114);
    expect(target.focus).toHaveBeenCalledWith(target.nativeTag);
    expect(positionsAtFocus).toEqual([114]);
  } finally {
    target.restore();
  }
});

it.each([
  ['zero size', 95, 10, 0, 0],
  ['nonfinite origin', Number.NaN, 10, 44, 44],
] as const)(
  'S9 S10 focuses at the last valid placement when modal show measures %s',
  async (_case, x, y, width, height) => {
    const target = mockScreenReaderTarget('Settings');
    const measure = measureFrames().mockImplementation(function (
      this: Parameters<typeof styles>[0],
      callback,
    ) {
      if (styles(this).alignSelf === 'flex-start') callback(305, 10, 44, 44);
      else callback(0, 0, 500, 300);
    });
    const account = (scale: number) => (
      <View style={{ transform: [{ scale }] }}>
        <KiUserMenu name="Mars Gotta">
          <KiMenuItem value="settings">Settings</KiMenuItem>
        </KiUserMenu>
      </View>
    );
    const panel = () => screen.getByTestId('kimen-composite-sheet');
    try {
      const view = await renderOverlay(account(1));
      await fireEvent.press(profile());
      const viewport = panel().parent;
      if (!viewport) throw new Error('Expected the safe viewport');
      await fireEvent(viewport, 'layout', layout(500, 300));
      await fireEvent(panel(), 'layout', layout(320, 75));
      expect(styles(panel()).start).toBe(29);
      await view.rerender(overlayTheme(account(0)));
      measure.mockImplementationOnce((callback) => {
        callback(x, y, width, height);
      });
      expect(target.focus).not.toHaveBeenCalled();
      await fireEvent(modal(), 'show');
      expect(styles(panel()).start).toBe(29);
      expect(target.focus).toHaveBeenCalledTimes(1);
      expect(target.focus).toHaveBeenCalledWith(target.nativeTag);
    } finally {
      target.restore();
    }
  },
);

it('S8 preserves page traversal when the initially open account menu uses a host portal', async () => {
  const portal = jest.fn((content: ReactNode) => content);
  const target = mockScreenReaderTarget('Settings');
  try {
    await renderOverlay(
      <KiUserMenu menuLabel="Account" open portal={portal}>
        <KiMenuItem value="settings">Settings</KiMenuItem>
      </KiUserMenu>,
    );
    expect(portal).toHaveBeenCalled();
    expect(screen.container.queryAll(({ type }) => type === 'Modal')).toHaveLength(0);
    expect(target.focus).not.toHaveBeenCalled();
  } finally {
    target.restore();
  }
});

it('S5 S8 carries the account menu overrides into a separate host without a provider', async () => {
  const portal = jest.fn<(content: ReactNode) => null>(() => null);
  await renderOverlay(<KiUserMenu name="Ada Lovelace" open portal={portal} />, {
    theme: material,
    scheme: 'dark',
    tokens: { 'ki-user-menu-panel-bg': '#112233', 'ki-user-menu-panel-fg': '#abcdef' },
  });
  const content = portal.mock.lastCall?.[0];
  expect(content).toBeDefined();
  const host = await render(<>{content}</>);
  expect(styles(host.getByTestId('kimen-composite-sheet')).backgroundColor).toBe('#112233');
  expect(styles(host.getByText('Ada Lovelace')).color).toBe('#abcdef');
  expect(host.getByRole('menuitem', { name: 'Sign out' })).toBeOnTheScreen();
});

it.each(['onmars', 'material3'] as const)(
  'S9 S10 keeps the %s account email and panel edge legible in increased contrast',
  async (name) => {
    for (const scheme of ['light', 'dark'] as const) {
      const selector = themeSelector(name);
      const theme: typeof selector = (settings) =>
        selector({ ...settings, increasedContrast: true });
      const view = await renderOverlay(
        <KiUserMenu name="Account" email="account@example.test" open />,
        { theme, scheme },
      );
      const page = theme({ scheme }).tokens['ki-surface-s0'];
      const { borderColor, backgroundColor } = styles(screen.getByTestId('kimen-composite-sheet'));
      const fill = String(backgroundColor);
      const edge = formComposite(String(borderColor), fill);
      expect(formContrast(edge, fill, page)).toBeGreaterThanOrEqual(3);
      expect(formContrast(edge, page, page)).toBeGreaterThanOrEqual(3);
      expect(
        formContrast(String(styles(screen.getByText('account@example.test')).color), fill, page),
      ).toBeGreaterThanOrEqual(7);
      await view.unmount();
    }
  },
);

it('S5 S10 uses the account preferred width and a content-sized scroll viewport', async () => {
  await renderOverlay(<KiUserMenu name="Mars Gotta" open />);
  const panel = screen.getByTestId('kimen-composite-sheet');
  if (!panel.parent) throw new Error('Expected the safe viewport');
  await fireEvent(panel.parent, 'layout', layout(402, 760));
  expect(styles(panel)).toMatchObject({ width: 320, maxWidth: 320, maxHeight: 640 });
  const scroll = first(panel.queryAll((node) => node.type === 'RCTScrollView'));
  expect(styles(scroll)).toMatchObject({ flexGrow: 0, flexShrink: 1 });
  await fireEvent(panel.parent, 'layout', layout(205, 165));
  expect(styles(panel)).toMatchObject({ width: 205, maxWidth: 205, maxHeight: 165 });
  expect(row('Sign out')).toBeOnTheScreen();
});

it('S1 S3 S7 restores account hierarchy, workspace graphics, separators and muted shortcuts', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 2 });
  await renderOverlay(
    <KiUserMenu name="Mars Gotta" email="mars@example.test" workspace="Studio" theme="system" open>
      <KiMenuItem value="settings" shortcut="Mod+,">
        Settings
      </KiMenuItem>
    </KiUserMenu>,
  );
  const workspace = row('Studio');
  const initial = within(workspace).getByText('S', { includeHiddenElements: true });
  const avatar = initial.parent;
  if (!avatar) throw new Error('Expected the workspace avatar');
  expect(initial).toBeOnTheScreen();
  expect(styles(avatar)).toMatchObject({ width: 44, height: 44 });
  expect(styles(avatar).borderRadius).toBeGreaterThanOrEqual(22);
  const workspaceLabel = screen.getByText('Studio');
  const labelColumn = workspaceLabel.parent;
  const chevrons = first(workspace.queryAll((node) => node.type.startsWith('RNSVGSvgView')));
  if (!labelColumn) throw new Error('Expected the workspace label column');
  let trailing = chevrons;
  while (trailing.parent && trailing.parent !== workspace) trailing = trailing.parent;
  expect(workspace.children.indexOf(trailing)).toBeGreaterThan(
    workspace.children.indexOf(labelColumn),
  );
  expect(styles(screen.getByText('Mars Gotta')).fontWeight).toBe(700);
  expect(styles(screen.getByText('Mod+,', { includeHiddenElements: true })).color).toBe('#5e5953');
  const panel = screen.getByTestId('kimen-composite-sheet');
  expect(
    panel.queryAll((node) => node.type === 'View' && styles(node).borderTopWidth === 1),
  ).toHaveLength(2);
  expect(
    panel.queryAll((node) => node.type === 'View' && styles(node).borderBottomWidth === 1),
  ).toHaveLength(1);
});
