// @native:ki-menu
// @spec:081-ki-menu
import { formComposite, formContrast } from '../src/form-contrast.js';
import { themeSelector } from './theme-support.js';
import type { ReactNode } from 'react';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, Keyboard, Platform, Pressable, Text, TextInput, View } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuGroup } from '@kimen/react-native/ki-menu-group';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import {
  action,
  first,
  hosts,
  material,
  measureFrames,
  measurePanel,
  mockScreenReaderTarget,
  modal,
  layout,
  scrim,
  spoken,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-menu');

const row = (name: string) => screen.getByRole('menuitem', { name });
const choices = (
  <>
    <KiMenuItem value="open">Open file</KiMenuItem>
    <KiMenuItem value="pin" type="checkbox">
      Pin file
    </KiMenuItem>
    <KiMenuItem value="locked" disabled>
      Rename file
    </KiMenuItem>
    <KiMenuGroup label="Sort">
      <KiMenuItem value="name" type="radio" checked>
        Name
      </KiMenuItem>
      <KiMenuItem value="date" type="radio">
        Date
      </KiMenuItem>
    </KiMenuGroup>
  </>
);

it('S23 names the menu independently of the invoker and updates the label while open', async () => {
  const anchor = <Pressable accessibilityRole="button" accessibilityLabel="Actions" />;
  const menu = (label: string) => (
    <KiMenu anchor={anchor} label={label} accessibilityLabel="Native actions">
      <KiMenuItem>Open file</KiMenuItem>
    </KiMenu>
  );
  const view = await renderOverlay(menu('Row actions'));
  await fireEvent.press(action('Actions'));
  expect(screen.getByTestId('kimen-composite-sheet').props.accessibilityLabel).toBe('Row actions');

  await view.rerender(overlayTheme(menu('More actions')));
  expect(screen.getByTestId('kimen-composite-sheet').props.accessibilityLabel).toBe('More actions');

  await view.rerender(overlayTheme(menu(' ')));
  expect(screen.getByTestId('kimen-composite-sheet').props.accessibilityLabel).toBe(
    'Native actions',
  );
});

it('S14 uses a destination button as the menu action, with a development warning', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const navigate = jest.fn();
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const click = jest.fn();
  await renderOverlay(
    <KiMenu
      anchor={
        <KiButton href="/files" expanded="false" onClick={click}>
          Files
        </KiButton>
      }
    >
      {choices}
    </KiMenu>,
    { onNavigate: navigate },
  );
  await fireEvent.press(screen.getByText('Files'));
  expect(row('Open file')).toBeOnTheScreen();
  expect(navigate).not.toHaveBeenCalled();
  expect(click).toHaveBeenCalledTimes(1);
  expect(action('Files').props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Collapse Files' },
  ]);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('destination'));
});

it.each([undefined, '/files'] as const)(
  'S14 gives menu state precedence over standalone toggle and disclosure with href %s',
  async (href) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const select = jest.fn();
    const click = jest.fn();
    const speech = spoken();
    const menu = (expanded: 'true' | 'false') => (
      <KiMenu
        anchor={
          <KiButton
            {...(href ? { href } : {})}
            toggle
            expanded={expanded}
            onKiChange={select}
            onClick={click}
          >
            Files
          </KiButton>
        }
      >
        {choices}
      </KiMenu>
    );
    const view = await renderOverlay(menu('false'));
    await view.rerender(overlayTheme(menu('true')));
    expect(speech).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Files'));
    expect(select).not.toHaveBeenCalled();
    expect(click).toHaveBeenCalledTimes(1);
    expect(action('Files').props.accessibilityActions).toEqual([
      { name: 'kimen-collapse', label: 'Collapse Files' },
    ]);
  },
);

it.each(['text', 'render prop', 'nested render prop'] as const)(
  'S14 follows the implicit name of a %s trigger on the open menu',
  async (kind) => {
    const menu = (name: string) => (
      <KiMenu
        anchor={
          <Pressable accessibilityRole="button">
            {kind === 'text' ? (
              <Text>{name}</Text>
            ) : (
              () =>
                kind === 'render prop' ? (
                  <Text>{name}</Text>
                ) : (
                  <View>
                    <View>
                      <Text>{name}</Text>
                    </View>
                  </View>
                )
            )}
          </Pressable>
        }
      >
        {choices}
      </KiMenu>
    );
    const view = await renderOverlay(menu('File actions'));
    const trigger = action('File actions');
    await fireEvent.press(trigger);
    const panel = screen.getByTestId('kimen-composite-sheet');
    expect(panel.props.accessibilityLabel).toBe('File actions');

    await view.rerender(overlayTheme(menu('Report actions')));
    expect(action('Report actions')).toBe(trigger);
    expect(screen.getByTestId('kimen-composite-sheet')).toBe(panel);
    expect(panel.props.accessibilityLabel).toBe('Report actions');
  },
);

it('S14 uses an explicit label for an opaque render-prop trigger', async () => {
  function FileActions() {
    return <Text>File actions</Text>;
  }
  await renderOverlay(
    <KiMenu
      label="File commands"
      anchor={<Pressable accessibilityRole="button">{() => <FileActions />}</Pressable>}
    >
      {choices}
    </KiMenu>,
  );
  await fireEvent.press(action('File actions'));
  expect(screen.getByTestId('kimen-composite-sheet').props.accessibilityLabel).toBe(
    'File commands',
  );
});

it('S14 opens an Android menu through a render-prop disclosure trigger', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const activate = jest.fn();
  await renderOverlay(
    <KiMenu
      anchor={
        <Pressable accessibilityRole="button" onPress={activate}>
          {() => <Text>File actions</Text>}
        </Pressable>
      }
    >
      {choices}
    </KiMenu>,
  );
  const anchor = action('File actions');
  expect(anchor.props.accessibilityActions).toEqual([
    { name: 'kimen-expand', label: 'Expand File actions' },
  ]);
  await fireEvent(anchor, 'accessibilityAction', { nativeEvent: { actionName: 'kimen-expand' } });
  expect(row('Open file')).toBeOnTheScreen();
  expect(activate).toHaveBeenCalledTimes(1);
});

it('S1 S5 S6 S7 S13 S14 exposes authored order and guards the item and invoker activation paths', async () => {
  const select = jest.fn();
  const authored = jest.fn();
  const open = jest.fn();
  await renderOverlay(
    <KiMenu
      anchor={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Files"
          onAccessibilityTap={open}
        />
      }
      onKiSelect={select}
    >
      <KiMenuItem value="open" onClick={authored}>
        Open file
      </KiMenuItem>
      <KiMenuItem value="locked" disabled>
        Rename file
      </KiMenuItem>
    </KiMenu>,
  );
  await fireEvent(action('Files'), 'accessibilityTap');
  expect(open).toHaveBeenCalledTimes(1);
  expect(state(action('Files')).expanded).toBe(true);
  expect(screen.getByTestId('kimen-composite-sheet').props).toMatchObject({
    role: 'menu',
    accessibilityLabel: 'Files',
  });
  expect(screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel)).toEqual([
    'Open file',
    'Rename file',
  ]);
  await fireEvent(row('Rename file'), 'accessibilityTap');
  expect(select).not.toHaveBeenCalled();
  await fireEvent(row('Open file'), 'accessibilityTap');
  expect(authored).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ value: 'open' });
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
});

it('S2 S3 uses the checkbox and radio close rules and stable action values', async () => {
  const select = jest.fn();
  const anchor = <Pressable accessibilityRole="button" accessibilityLabel="Files" />;
  await renderOverlay(
    <KiMenu anchor={anchor} onKiSelect={select}>
      {choices}
    </KiMenu>,
  );
  await fireEvent.press(action('Files'));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Pin file' }));
  expect(state(screen.getByRole('checkbox', { name: 'Pin file' })).checked).toBe(true);
  expect(select).toHaveBeenLastCalledWith({ value: 'pin', checked: true });
  await fireEvent.press(screen.getByRole('radio', { name: 'Date' }));
  expect(select).toHaveBeenLastCalledWith({ value: 'date', checked: true });
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
  await fireEvent.press(action('Files'));
  expect(state(screen.getByRole('radio', { name: 'Date' })).checked).toBe(true);
  expect(state(screen.getByRole('radio', { name: 'Name' })).checked).toBe(false);
  expect(state(screen.getByRole('checkbox', { name: 'Pin file' })).checked).toBe(true);
});

it('S4 S8 closes from an outside touch or the platform request', async () => {
  const view = await renderOverlay(<KiMenu open>{choices}</KiMenu>);
  measurePanel(50, 50, 200, 300);
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
  await view.rerender(overlayTheme(<KiMenu open={false}>{choices}</KiMenu>));
  await view.rerender(overlayTheme(<KiMenu open>{choices}</KiMenu>));
  await fireEvent(modal(), 'requestClose');
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
});

it('S10 S11 S12 S19 S20 S21 filters in place, announces matches and exposes the clear action', async () => {
  const inputFocus = jest.spyOn(
    (TextInput as unknown as { prototype: { focus: () => void } }).prototype,
    'focus',
  );
  const announce = spoken();
  await renderOverlay(
    <KiMenu open filterLabel="Search actions" clearLabel="Clear search">
      {choices}
    </KiMenu>,
  );
  const filter = screen.getByLabelText('Search actions');
  const filterRow = filter.parent;
  if (!filterRow) throw new Error('Expected filter row');
  expect(styles(filterRow).borderWidth).toBeGreaterThan(0);
  await fireEvent.changeText(filter, 'file');
  expect(announce).toHaveBeenCalledWith('Matching actions: 3');
  expect(screen.queryByRole('radio')).toBeNull();
  await fireEvent(action('Clear search'), 'accessibilityTap');
  expect(filter.props.value).toBe('');
  expect(inputFocus).toHaveBeenCalledTimes(1);
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  expect(announce).toHaveBeenLastCalledWith('Matching actions: 5');
});

it('S10 filters without telling diacritics apart', async () => {
  const announce = spoken();
  await renderOverlay(
    <KiMenu open filterLabel="Search actions">
      <KiMenuItem value="settings">Configuración</KiMenuItem>
      <KiMenuItem value="leave">Salir</KiMenuItem>
    </KiMenu>,
  );
  await fireEvent.changeText(screen.getByLabelText('Search actions'), 'configuracion');
  expect(announce).toHaveBeenLastCalledWith('Matching actions: 1');
});

it('S15 S16 S17 S18 anchors within the usable frame and obtains its paint from the selected theme', async () => {
  const anchor = (
    <Pressable accessibilityRole="button" accessibilityLabel="Files">
      <Text>Files</Text>
    </Pressable>
  );
  measureFrames([40, 260, 80, 20], [40, 260, 80, 20], [0, 0, 320, 300]);
  const view = await renderOverlay(
    <KiMenu anchor={anchor} open>
      {choices}
    </KiMenu>,
  );
  const panel = () => screen.getByTestId('kimen-composite-sheet');
  const onmars = styles(panel()).backgroundColor;
  const viewport = panel().parent;
  if (!viewport) throw new Error('Expected the safe-area child');
  await fireEvent(viewport, 'layout', layout(320, 300));
  await fireEvent(panel(), 'layout', layout(110, 100));
  expect(styles(panel()).position).toBe('absolute');
  expect(Number(styles(panel()).top)).toBeLessThan(260);
  await view.rerender(
    overlayTheme(
      <KiMenu anchor={anchor} open>
        {choices}
      </KiMenu>,
      { theme: material, scheme: 'dark', direction: 'rtl' },
    ),
  );
  await fireEvent(panel(), 'layout', layout(110, 100));
  expect(styles(panel()).backgroundColor).not.toBe(onmars);
  expect(styles(panel()).direction).toBe('rtl');
});

it('S17 clamps to the latest safe-area layout while its window measurement is stale', async () => {
  const anchor = <Pressable accessibilityRole="button" accessibilityLabel="Files" />;
  const measure = measureFrames([240, 225, 44, 44], [240, 225, 44, 44], [0, 0, 320, 300]);
  await renderOverlay(
    <KiMenu anchor={anchor} open>
      {choices}
    </KiMenu>,
  );
  measure.mockImplementation((callback) => {
    callback(0, 0, 320, 300);
  });
  const panel = screen.getByTestId('kimen-composite-sheet');
  await fireEvent(panel, 'layout', layout(280, 200));
  const viewport = panel.parent;
  if (!viewport) throw new Error('Expected the safe-area child');
  await fireEvent(viewport, 'layout', layout(205, 165));
  expect(styles(panel)).toMatchObject({ maxWidth: 205, maxHeight: 165, start: 0, top: 0 });
});

it('S9 keeps the app action and menu items in the same native window when the host supplies a portal', async () => {
  const portal = jest.fn((content: ReactNode) => content);
  const save = jest.fn();
  await renderOverlay(
    <>
      <KiMenu open portal={portal}>
        {choices}
      </KiMenu>
      <Pressable accessibilityRole="button" accessibilityLabel="Save" onPress={save} />
    </>,
  );
  expect(portal).toHaveBeenCalled();
  expect(screen.container.queryAll(({ type }) => type === 'Modal')).toHaveLength(0);
  expect(screen.getByRole('menuitem', { name: 'Open file' })).toBeOnTheScreen();
  await fireEvent.press(action('Save'));
  expect(save).toHaveBeenCalledTimes(1);
});

it('S6 S12 maps Android focus from the filter and around disabled and filtered actions', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const target = mockScreenReaderTarget('Archive');
  const select = jest.fn();
  try {
    await renderOverlay(
      <KiMenu open filterLabel="Find action" onKiSelect={select}>
        <KiMenuItem value="open">Open</KiMenuItem>
        <KiMenuItem value="blocked" disabled>
          Blocked
        </KiMenuItem>
        <KiMenuItem value="archive">Archive</KiMenuItem>
      </KiMenu>,
    );
    expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveProp(
      'nextFocusDown',
      target.nativeTag,
    );
    const filter = screen.getByLabelText('Find action');
    await fireEvent.changeText(filter, 'arch');
    expect(filter).toHaveProp('nextFocusDown', target.nativeTag);
    await fireEvent(screen.getByRole('menuitem', { name: 'Archive' }), 'focus');
    expect(select).not.toHaveBeenCalled();
  } finally {
    target.restore();
  }
});

it('S16 constrains an intrinsic menu and its close action to the keyboard-adjusted viewport', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 320, height: 600, scale: 1, fontScale: 1 });
  const listeners = new Map<string, () => void>();
  const original = Keyboard.addListener.bind(Keyboard);
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
    listeners.set(event, () =>
      listener({ endCoordinates: { screenY: 260, height: 340 } } as Parameters<typeof listener>[0]),
    );
    return original(event, listener);
  });
  measureFrames([40, 100, 80, 20], [40, 100, 80, 20], [0, 0, 320, 600]);
  await renderOverlay(
    <KiMenu open anchor={<Pressable accessibilityLabel="Actions" />} filterLabel="Search">
      <KiMenuItem>Open</KiMenuItem>
    </KiMenu>,
  );
  const panel = screen.getByTestId('kimen-composite-sheet');
  const viewport = panel.parent;
  if (!viewport) throw new Error('Expected safe viewport');
  await fireEvent(viewport, 'layout', layout(320, 600));
  const scroll = first(hosts('RCTScrollView'));
  expect(styles(scroll).flexGrow).toBe(0);
  await fireEvent(scroll, 'contentSizeChange', 224, 120);
  const close = screen.getByRole('button', { name: 'Close' });
  const footer = close.parent;
  if (!footer) throw new Error('Expected close footer');
  await fireEvent(footer, 'layout', layout(50, 44));
  expect(Number(styles(panel).height)).toBeLessThan(180);
  await fireEvent(panel, 'layout', layout(224, 174));
  await act(() => listeners.get('keyboardDidShow')?.());
  expect(Number(styles(panel).top) + Number(styles(panel).height)).toBeLessThanOrEqual(260);
  expect(Number(styles(panel).maxHeight)).toBeLessThanOrEqual(260);
  expect(close).toBeOnTheScreen();
  await fireEvent(scroll, 'contentSizeChange', 224, 420);
  expect(styles(panel).height).toBe(260);
  expect(styles(panel).top).toBe(0);
  expect(styles(footer).flexShrink).toBe(0);
  expect(styles(scroll).flexShrink).toBe(1);
  await act(() => listeners.get('keyboardDidHide')?.());
  expect(Number(styles(panel).maxHeight)).toBe(600);
});

it.each(['onmars', 'material3'] as const)(
  'S15 S18 draws a 3:1 increased-contrast menu edge in %s',
  async (name) => {
    for (const scheme of ['light', 'dark'] as const) {
      const theme = themeSelector(name);
      const view = await renderOverlay(<KiMenu open>{choices}</KiMenu>, {
        theme,
        scheme,
        increasedContrast: true,
      });
      const page = theme({ scheme }).tokens['ki-surface-s0'];
      const { borderColor, backgroundColor, borderWidth } = styles(
        screen.getByTestId('kimen-composite-sheet'),
      );
      const fill = String(backgroundColor);
      const edge = formComposite(String(borderColor), fill);
      expect(borderWidth).toBeGreaterThan(0);
      expect(formContrast(edge, fill, page)).toBeGreaterThanOrEqual(3);
      expect(formContrast(edge, page, page)).toBeGreaterThanOrEqual(3);
      await view.unmount();
    }
  },
);
