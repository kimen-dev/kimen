// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { execFileSync } from 'node:child_process';
import type { ReactElement } from 'react';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import {
  AccessibilityInfo,
  I18nManager,
  Image,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';

import '@kimen/react-native/icons/x';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIcon } from '@kimen/react-native/ki-icon';
import { KiLink } from '@kimen/react-native/ki-link';
import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens as badgeTokens } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as buttonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as iconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as itemTokens } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as spinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialList } from '@kimen/react-native/theme/material3/ki-list';
import { tokens as materialItem } from '@kimen/react-native/theme/material3/ki-list-item';
import { renderThemed, state, styles, themed } from './support.js';

const theme = { groups: [tokens, itemTokens, link] };
const option = (name: string) => screen.getByLabelText(name);

it('S2 S6 S8 restores and submits the primary value of a secondary-only row', async () => {
  const onKiChange = jest.fn();
  const list = (value: string | null) => (
    <KiList selection="single" value={value} onKiChange={onKiChange}>
      <KiListItem secondary="North" />
    </KiList>
  );
  const view = await renderThemed(list(''), theme);
  expect(state(option('North')).checked).toBe(true);
  await view.rerender(themed(list(null), theme));
  expect(state(option('North')).checked).toBe(false);
  await fireEvent.press(option('North'));
  expect(onKiChange.mock.calls).toEqual([[{ value: '' }]]);
});

it('S2 S6 names a selectable row from authored caption text instead of its identifier', async () => {
  function Caption({ children }: { children: string }) {
    return <Text>{children}</Text>;
  }
  const change = jest.fn();
  await renderThemed(
    <KiList selection="single" onKiChange={change}>
      <KiListItem value="north-001">
        <Caption>North</Caption>
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'North' }));
  expect(change.mock.calls).toEqual([[{ value: 'north-001' }]]);
});

it('S2 S4 S5 S8 changes selection after activation and keeps disabled rows out of hardware focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn(() => {
    expect(state(option('South')).checked).toBe(true);
  });
  await renderThemed(
    <KiList selection="single" label="Regions" onKiChange={change}>
      <KiListItem selected>North</KiListItem>
      <KiListItem disabled>Central</KiListItem>
      <KiListItem value="south">South</KiListItem>
    </KiList>,
    theme,
  );
  expect(screen.getByLabelText('Regions').props.focusable).toBe(false);
  expect(screen.getAllByRole('radio').map(({ props }) => props.accessibilityLabel)).toEqual([
    'North',
    'South',
  ]);
  const disabled = screen.getByLabelText('Central');
  expect(disabled.props).toMatchObject({
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    role: 'radio',
  });
  await fireEvent(disabled, 'accessibilityTap');
  await fireEvent(option('South'), 'focus');
  expect(state(option('North')).checked).toBe(true);
  expect(change).not.toHaveBeenCalled();
  await fireEvent(option('South'), 'accessibilityTap');
  expect(state(option('North')).checked).toBe(false);
  expect(change.mock.calls).toEqual([[{ value: 'south' }]]);
});

it('S6 toggles a multiple choice once per native activation in source order', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiList selection="multiple" label="Regions" onKiChange={change}>
      <KiListItem>North</KiListItem>
      <KiListItem selected>South</KiListItem>
    </KiList>,
    theme,
  );
  await userEvent.setup().press(option('North'));
  expect(change.mock.calls).toEqual([[{ value: ['North', 'South'] }]]);
  await fireEvent(option('South'), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ value: ['North', 'South'] }], [{ value: ['North'] }]]);
});

it.each([
  { selection: 'single', role: 'radio', value: 'North' },
  { selection: 'multiple', role: 'checkbox', value: ['North'] },
] as const)(
  'S2 S6 S8 uses text in a layout View as the $role name and default value',
  async ({ selection, role, value }) => {
    const change = jest.fn();
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <View>
            <Text>North</Text>
          </View>
        </KiListItem>
      </KiList>,
      theme,
    );
    expect(screen.getByText('North', { includeHiddenElements: true })).toBeOnTheScreen();
    const choice = screen.getByRole(role, { name: 'North' });
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value }]]);
    expect(choice).toHaveProp('accessibilityLabel', 'North');
  },
);

it('S6 S8 reads nested layout text and skips independently named, semantic and interactive children', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const change = jest.fn();
  await renderThemed(
    <KiList selection="multiple" onKiChange={change}>
      <KiListItem>
        <View>
          <>
            <View>
              <Text>North</Text>
            </View>
            <View accessibilityLabel="Region badge">
              <Text>Popular</Text>
            </View>
            <View accessibilityRole="header">
              <Text>Region</Text>
            </View>
            <Text onPress={jest.fn()}>Preview</Text>
          </>
        </View>
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('checkbox', { name: 'North' }));
  expect(change.mock.calls).toEqual([[{ value: ['North'] }]]);
});

it.each([
  { name: 'North', value: 'North (ID)', explicit: undefined },
  { name: 'North', value: '', explicit: '' },
])(
  'S2 S6 S8 restores and emits value "$value" while speaking "$name"',
  async ({ name, value, explicit }) => {
    const change = jest.fn();
    const caption = (
      <Text>
        North<Text aria-hidden>{' (ID)'}</Text>
      </Text>
    );
    const list = (saved: string | null) => (
      <KiList selection="single" value={saved} onKiChange={change}>
        <KiListItem {...(explicit === undefined ? {} : { value: explicit })}>{caption}</KiListItem>
      </KiList>
    );
    const view = await renderThemed(list(value), theme);
    expect(state(screen.getByRole('radio', { name })).checked).toBe(true);
    await view.rerender(themed(list(null), theme));
    await fireEvent.press(screen.getByRole('radio', { name }));
    expect(change.mock.calls).toEqual([[{ value }]]);
  },
);

it('S6 S8 keeps the legacy block separator inside an inline row caption', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiList selection="single" onKiChange={change}>
      <KiListItem>
        <Text>
          <View>
            <Text>North</Text>
            <Text>Pacific</Text>
          </View>
        </Text>
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'NorthPacific' }));
  expect(change.mock.calls).toEqual([[{ value: 'North Pacific' }]]);
});

it('S2 S8 keeps an explicit value while naming the radio from nested layout text', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiList selection="single" onKiChange={change}>
      <KiListItem value="north-region">
        <View>
          <View>
            <Text>North</Text>
          </View>
        </View>
      </KiListItem>
    </KiList>,
    theme,
  );
  const radio = screen.getByRole('radio', { name: 'North' });
  expect(radio).toHaveProp('accessibilityLabel', 'North');
  await fireEvent.press(radio);
  expect(change.mock.calls).toEqual([[{ value: 'north-region' }]]);
});

it('S1 S15 S19 S20 S21 S22 preserves authored navigation, route rules and theme treatment', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const route = jest.fn();
  await renderThemed(
    <KiList label="Pages">
      <KiListItem href="/archive">Archive</KiListItem>
      <KiListItem href="/wrong">
        <KiLink href="/project">Project</KiLink>
      </KiListItem>
      <KiListItem href="java\tscript:bad">Unsafe</KiListItem>
    </KiList>,
    { ...theme, onNavigate: route },
  );
  await fireEvent(screen.getByRole('link', { name: 'Archive' }), 'accessibilityTap');
  await userEvent.setup().press(screen.getByRole('link', { name: 'Project' }));
  await fireEvent(screen.getByRole('link', { name: 'Unsafe' }), 'accessibilityTap');
  expect(route.mock.calls).toEqual([['/archive'], ['/project']]);
  expect(styles(screen.getByRole('link', { name: 'Archive' })).direction).toBe('rtl');
  expect(screen.getByRole('link', { name: 'Project' }).props.focusable).toBe(true);
});

it('S3 S9 warns about conflicting interactions and names an independent direct control', async () => {
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const control = <Pressable accessibilityRole="switch" onPress={() => undefined} />;
  await renderThemed(
    <KiList label="Settings">
      <KiListItem href="/wrong" end={control}>
        Email updates
      </KiListItem>
    </KiList>,
    theme,
  );
  expect(warning).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('switch', { name: 'Email updates' })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: 'Email updates' })).toBeOnTheScreen();
});

it('S13 S14 S16 S17 S18 paints selected and focused rows and provides spacing and touch targets', async () => {
  const list = (
    <KiList selection="multiple" label="Regions">
      <KiListItem selected>North</KiListItem>
      <KiListItem>South</KiListItem>
    </KiList>
  );
  const view = await renderThemed(list, theme);
  const resting = styles(option('North')).backgroundColor;
  const settings = {
    scheme: 'dark' as const,
    density: 'touch' as const,
    groups: [materialList, materialItem],
    theme: (options: Parameters<typeof material>[0]) =>
      material({ ...options, increasedContrast: true, reducedMotion: true }),
  };
  await view.rerender(themed(list, settings));
  expect(styles(option('North')).backgroundColor).not.toBe(resting);
  expect(styles(option('North')).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(screen.getByLabelText('Regions')).paddingInline).toBeGreaterThan(0);
  expect(styles(screen.getByLabelText('Regions')).gap).toBeGreaterThan(0);
  await fireEvent(option('North'), 'focus');
  expect(state(option('North')).checked).toBe(true);
});

it('S17 gives the dense accessible link a touch floor beside a trailing action', async () => {
  const navigate = jest.fn();
  const remove = jest.fn();
  await renderThemed(
    <View testID="dense-link-fixture">
      <KiList>
        <KiListItem
          size="sm"
          href="/north"
          end={
            <Pressable role="button" onPress={remove}>
              <Text>Remove</Text>
            </Pressable>
          }
        >
          North
        </KiListItem>
      </KiList>
    </View>,
    { ...theme, onNavigate: navigate },
  );
  const target = screen.getByRole('link', { name: 'North' });
  expect(styles(target)).toMatchObject({ minWidth: 44, minHeight: 44 });
  const action = screen.getByRole('button', { name: 'Remove' });
  const probe = process.env.KIMEN_NOTE_YOGA;
  if (probe) {
    const root = screen.getByTestId('dense-link-fixture');
    type Host = typeof target;
    const hosts = new Set([root]);
    for (const leaf of [target, action, screen.getByText('North'), screen.getByText('Remove')]) {
      for (let host: Host | null = leaf; host && host !== root; host = host.parent) hosts.add(host);
    }
    const rows: string[] = [];
    let targetIndex = -1;
    function add(host: Host, parent: number) {
      const index = rows.length;
      if (host === target) targetIndex = index;
      const fields = Object.entries(styles(host)).flatMap(([key, value]) =>
        typeof value === 'string' || typeof value === 'number'
          ? [key, JSON.stringify(String(value))]
          : [],
      );
      rows.push([parent, 'view', fields.length / 2, ...fields].join(' '));
      for (const child of host.children) {
        if (typeof child !== 'string' && hosts.has(child)) add(child, index);
      }
    }
    add(root, -1);
    const geometry = execFileSync(probe, ['240', '640'], {
      encoding: 'utf8',
      input: rows.join('\n'),
    })
      .trim()
      .split('\n');
    const [left = NaN, top = NaN, right = NaN, bottom = NaN] =
      geometry[targetIndex]?.split(' ').map(Number) ?? [];
    expect(right - left).toBeGreaterThanOrEqual(44);
    expect(bottom - top).toBeGreaterThanOrEqual(44);
  }
  await userEvent.setup().press(action);
  expect(remove).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
  await fireEvent(target, 'accessibilityTap');
  expect(navigate.mock.calls).toEqual([['/north']]);
});

it('S9 preserves a trailing button name from semantic Text', async () => {
  const remove = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={remove}>
            <Text accessibilityRole="text">Remove</Text>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(remove).toHaveBeenCalledTimes(1);
});

const selectionModes = [
  { selection: 'single', role: 'radio' },
  { selection: 'multiple', role: 'checkbox' },
] as const;

it.each(selectionModes)(
  'S2 S6 S8 excludes authored responder actions from the $role name and value',
  async ({ selection, role }) => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const change = jest.fn();
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <View>
            <Text>North</Text>
            <View onResponderRelease={jest.fn()}>
              <Text>Remove</Text>
            </View>
            <View onResponderGrant={jest.fn<() => void>()}>
              <Text>Zoom</Text>
            </View>
          </View>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? 'North' : ['North'] }]]);
    expect(choice).toHaveProp('accessibilityLabel', 'North');
  },
);

it.each(selectionModes)(
  'S2 S6 S8 uses the resolved display style for the $role name and value',
  async ({ selection, role }) => {
    const change = jest.fn();
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <View>
            <View style={[{ display: 'flex' }, [null, { display: 'none' }]]}>
              <Text>South</Text>
            </View>
            <Text style={{ display: 'none' }}>West</Text>
            <View style={[{ display: 'none' }, [{ display: 'flex' }]]}>
              <Text>North</Text>
            </View>
          </View>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? 'North' : ['North'] }]]);
    expect(choice).toHaveProp('accessibilityLabel', 'North');
  },
);

it.each(selectionModes)(
  'S2 S6 S8 preserves inline Text joins and block boundaries in the $role name and value',
  async ({ selection, role }) => {
    const change = jest.fn();
    const name = 'Northeast Pacific Coast';
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <View>
            <Text>
              North<Text>east</Text>
            </Text>
          </View>
          <View>
            <Text>
              Pacific <Text>Coast</Text>
            </Text>
          </View>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? name : [name] }]]);
    expect(choice).toHaveProp('accessibilityLabel', name);
  },
);

it.each(selectionModes)(
  'S2 S6 S8 keeps capture-only View text in the $role name and value',
  async ({ selection, role }) => {
    const capture = jest.fn(() => false);
    const change = jest.fn();
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <View onStartShouldSetResponderCapture={capture}>
            <Text>North</Text>
          </View>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? 'North' : ['North'] }]]);
    expect(choice).toHaveProp('accessibilityLabel', 'North');
    expect(capture).not.toHaveBeenCalled();
  },
);

it.each(selectionModes)(
  'S2 S6 S8 keeps passive responder Text in the $role name and value',
  async ({ selection, role }) => {
    const start = jest.fn(() => true);
    const termination = jest.fn(() => false);
    const change = jest.fn();
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <Text onStartShouldSetResponder={start} onResponderTerminationRequest={termination}>
            North
          </Text>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? 'North' : ['North'] }]]);
    expect(choice).toHaveProp('accessibilityLabel', 'North');
    expect(start).not.toHaveBeenCalled();
    expect(termination).not.toHaveBeenCalled();
  },
);

it.each([
  { title: 'plain', role: undefined },
  { title: 'semantic', role: 'text' },
] as const)('S9 preserves a trailing button name from wrapped $title Text', async ({ role }) => {
  const remove = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={remove}>
            <View>
              <Text accessibilityRole={role}>Remove</Text>
            </View>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(remove).toHaveBeenCalledTimes(1);
});

it('S9 preserves the trailing button’s explicit accessibility name', async () => {
  const remove = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem end={<Pressable role="button" aria-label="Remove" onPress={remove} />}>
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(remove).toHaveBeenCalledTimes(1);
});

it.each(selectionModes)(
  'S2 S6 S8 excludes responder drags from the $role name and value',
  async ({ selection, role }) => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const start = jest.fn(() => true);
    const move = jest.fn(() => true);
    const scrub = jest.fn();
    const change = jest.fn();
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <Text onResponderMove={jest.fn()}>North</Text>
          <View onStartShouldSetResponder={start} onResponderMove={scrub}>
            <Text>Scrub</Text>
          </View>
          <Text onMoveShouldSetResponder={move} onResponderMove={scrub}>
            Scrub
          </Text>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? 'North' : ['North'] }]]);
    expect(choice).toHaveProp('accessibilityLabel', 'North');
    expect(start).not.toHaveBeenCalled();
    expect(move).not.toHaveBeenCalled();
  },
);

it.each(selectionModes)(
  'S2 S6 S8 reads through passive presentational wrappers in the $role name and value',
  async ({ selection, role }) => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const change = jest.fn();
    const name = 'North Pacific Coast';
    await renderThemed(
      <KiList selection={selection} onKiChange={change}>
        <KiListItem>
          <View role="none">
            <Text>North</Text>
          </View>
          <View role="presentation">
            <Text>Pacific</Text>
          </View>
          <View accessibilityRole="none">
            <Text>Coast</Text>
          </View>
          <View role="none" accessibilityLabel="Region badge">
            <Text>Popular</Text>
          </View>
          <Text role="presentation" onPress={jest.fn()}>
            Preview
          </Text>
        </KiListItem>
      </KiList>,
      theme,
    );
    const choice = screen.getByRole(role);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: selection === 'single' ? name : [name] }]]);
    expect(choice).toHaveProp('accessibilityLabel', name);
  },
);

it.each([
  { title: 'role none', props: { role: 'none' } },
  { title: 'role presentation', props: { role: 'presentation' } },
  { title: 'accessibilityRole none', props: { accessibilityRole: 'none' } },
] as const)('S9 reads a trailing name through a wrapper with $title', async ({ props }) => {
  const remove = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={remove}>
            <View {...props}>
              <Text>Remove</Text>
            </View>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(remove).toHaveBeenCalledTimes(1);
});

it('S9 preserves a trailing button name supplied by its Text accessibility label', async () => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <Text accessibilityLabel="Remove permanently">×</Text>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  const button = screen.getByRole('button', { name: 'Remove permanently' });
  expect(button.props.accessibilityLabel).toBeUndefined();
});

it('S9 leaves the native name intact across passive layout children', async () => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <Text>Remove</Text>
            <View accessibilityRole="text">
              <Text>permanently</Text>
            </View>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  const button = screen.getByRole('button', { name: 'Remove permanently' });
  expect(button.props.accessibilityLabel).toBeUndefined();
});

it('S9 preserves a trailing button name supplied by an Image', async () => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <Image accessible accessibilityLabel="Remove permanently" source={{ uri: 'remove' }} />
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  const button = screen.getByRole('button', { name: 'Remove permanently' });
  expect(button.props.accessibilityLabel).toBeUndefined();
});

it('S9 lets a KiBadge supply a trailing button name', async () => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <KiBadge>Remove</KiBadge>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    { groups: [...theme.groups, badgeTokens] },
  );
  const button = screen.getByRole('button', { name: 'Remove' });
  expect(button.props.accessibilityLabel).toBeUndefined();
});

it.each([
  { title: 'accessibilityElementsHidden', props: { accessibilityElementsHidden: true } },
  {
    title: 'importantForAccessibility no-hide-descendants',
    props: { importantForAccessibility: 'no-hide-descendants' },
  },
  { title: 'aria-hidden', props: { 'aria-hidden': true } },
] as const)('S9 uses the row name when trailing content is hidden by $title', async ({ props }) => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <View>
              <View {...props} accessibilityLabel="Decorative label">
                <Text>Decoration</Text>
              </View>
            </View>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  const button = screen.getByRole('button', { name: 'North' });
  expect(button).toHaveProp('accessibilityLabel', 'North');
});

it('S9 uses the row name when the resolved trailing content style is display none', async () => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <View style={[{ display: 'flex' }, [null, { display: 'none' }]]}>
              <Text>Decoration</Text>
            </View>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  expect(screen.getByRole('button', { name: 'North' })).toHaveProp('accessibilityLabel', 'North');
});

it('S9 uses the row name for an icon-only trailing button with no exposed content', async () => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <View accessibilityElementsHidden>
              <Image source={{ uri: 'remove' }} />
            </View>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    theme,
  );
  expect(screen.getByRole('button', { name: 'North' })).toHaveProp('accessibilityLabel', 'North');
});

it.each([
  { content: 'empty', button: <KiButton /> },
  { content: 'accessory-only', button: <KiButton start={<Text>Decoration</Text>} /> },
])('S9 names an $content trailing KiButton from its row', async ({ button }) => {
  await renderThemed(
    <KiList>
      <KiListItem end={button}>North</KiListItem>
    </KiList>,
    { groups: [...theme.groups, buttonTokens, spinnerTokens] },
  );
  expect(screen.getByRole('button', { name: 'North' })).toHaveProp('accessibilityLabel', 'North');
});

it.each([
  { variant: 'decorative', label: undefined, name: 'North', fallback: 'North' },
  { variant: 'labelled', label: 'Remove', name: 'Remove', fallback: undefined },
])('S9 names a trailing button containing a $variant KiIcon', async ({ label, name, fallback }) => {
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={jest.fn()}>
            <KiIcon name="x" label={label} />
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    { groups: [...theme.groups, iconTokens] },
  );
  expect(screen.getByRole('button', { name }).props.accessibilityLabel).toBe(fallback);
});

it.each([
  { shape: 'array', collect: (action: ReactElement) => [action] },
  { shape: 'fragment', collect: (action: ReactElement) => <>{action}</> },
  { shape: 'iterable', collect: (action: ReactElement) => new Set([<>{action}</>]) },
])('S9 names and activates an icon-only action from a trailing $shape', async ({ collect }) => {
  const remove = jest.fn();
  await renderThemed(
    <KiListItem end={collect(<Pressable role="button" onPress={remove} />)}>North</KiListItem>,
    theme,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'North' }));
  expect(remove).toHaveBeenCalledTimes(1);
});

it('S9 names and activates a trailing button whose labelled KiIcon has no registered glyph', async () => {
  const remove = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem
        end={
          <Pressable role="button" onPress={remove}>
            <KiIcon name="unregistered" label="Remove" />
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    { groups: [...theme.groups, iconTokens] },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'North' }));
  expect(remove).toHaveBeenCalledTimes(1);
});

it('S10 S11 S12 submits selected list values in reading order and restores initial selection', async () => {
  const named = { name: 'route', required: true };
  const form = await renderAuthoredForm(
    <KiList {...named} label="Route" selection="multiple">
      <KiListItem value="north" selected>
        North
      </KiListItem>
      <KiListItem value="south">South</KiListItem>
    </KiList>,
    theme.groups,
  );
  await fireEvent.press(option('South'));
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { route: ['north', 'south'] } });
  await fireEvent.press(option('North'));
  await fireEvent.press(option('South'));
  form.submitted.mockClear();
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  await form.reset();
  expect(await form.entries()).toEqual([['route', 'north']]);
});

it('S10 S11 submits the displayed list choice after an activation with no host echo', async () => {
  const form = await renderAuthoredForm(
    <KiList name="route" label="Route" value="north" selection="single" required>
      <KiListItem value="north">North</KiListItem>
      <KiListItem value="south">South</KiListItem>
    </KiList>,
    theme.groups,
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'South' }));
  expect(state(screen.getByRole('radio', { name: 'South' })).checked).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { route: 'south' } });
});

it('S12 restores the host selection on reset after a local edit', async () => {
  const change = jest.fn();
  const form = await renderAuthoredForm(
    <KiList name="route" label="Route" value="north" selection="single" onKiChange={change}>
      <KiListItem value="north">North</KiListItem>
      <KiListItem value="south">South</KiListItem>
    </KiList>,
    theme.groups,
  );
  await fireEvent.press(option('South'));
  expect(state(option('South')).checked).toBe(true);
  await form.reset();
  expect(state(option('North')).checked).toBe(true);
  expect(state(option('South')).checked).toBe(false);
  expect(change.mock.calls).toEqual([[{ value: 'south' }]]);
  await form.submit();
  expect(form.submitted.mock.calls).toEqual([[{ values: { route: 'north' } }]]);
});

it.each([false, true])(
  'S11 focuses the first enabled option for a required list (from summary: %s)',
  async (summary) => {
    const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
    const tags = new Map([
      ['Route', 201],
      ['Closed', 202],
      ['North', 203],
      ['South', 204],
    ]);
    jest
      .spyOn(native, 'findNodeHandle', 'get')
      .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
        tags.get(props.accessibilityLabel ?? ''),
      );
    const focus = jest
      .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
      .mockImplementation(() => undefined);
    const form = await renderAuthoredForm(
      <KiList name="route" label="Route" selection="single" required>
        <KiListItem disabled>Closed</KiListItem>
        <KiListItem>North</KiListItem>
        <KiListItem>South</KiListItem>
      </KiList>,
      theme.groups,
    );
    await form.submit();
    expect(form.submitted).not.toHaveBeenCalled();
    if (summary) {
      focus.mockClear();
      await fireEvent.press(screen.getByRole('button', { name: /^Route:/u }));
    }
    expect(focus.mock.calls).toEqual([[203]]);
    expect(state(option('North')).checked).toBe(false);
  },
);
