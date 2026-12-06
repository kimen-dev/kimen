// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent, within } from '@testing-library/react-native';
import { Fragment, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import * as listItem from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-list-item';
import { hosts, renderThemed, state, styles, themed } from './support.js';

const theme = { groups: [tokens, item] };
const { KiListItem, KiListItemAction } = listItem;
const option = (name: string) => screen.getByLabelText(name);

it('S14 S16 keeps the focused native link host when accessory slots and caption wrappers change', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const navigate = jest.fn();
  const remove = jest.fn();
  const ring = '#7458d4';
  const settings = { ...theme, onNavigate: navigate, tokens: { 'ki-focus-ring-color': ring } };
  function Badge() {
    return <Text>New</Text>;
  }
  const row = (
    badge: boolean,
    trailing: boolean,
    Caption: typeof Text | typeof View | typeof ScrollView = Text,
  ) => (
    <KiListItem
      href="/north"
      start={badge ? <Badge /> : undefined}
      end={
        trailing ? (
          <Pressable role="button" onPress={remove}>
            <Text>Remove</Text>
          </Pressable>
        ) : undefined
      }
    >
      <Caption>
        <Text>North</Text>
      </Caption>
    </KiListItem>
  );
  const mounted = await renderThemed(row(false, false), settings);
  const link = () => screen.getByRole('link', { name: 'North' });
  const target = link();
  const hasFocusRing = () => hosts('View').some((host) => styles(host).borderColor === ring);
  await fireEvent(target, 'focus');
  expect(hasFocusRing()).toBe(true);
  await mounted.rerender(themed(row(true, false), settings));
  expect(link()).toBe(target);
  expect(hasFocusRing()).toBe(true);
  await mounted.rerender(themed(row(false, true), settings));
  expect(link()).toBe(target);
  expect(within(target).getByText('North')).toBeOnTheScreen();
  await userEvent.setup().press(screen.getByRole('button', { name: 'Remove' }));
  expect(remove).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
  for (const Caption of [View, ScrollView, Text]) {
    await mounted.rerender(themed(row(false, true, Caption), settings));
    expect(link()).toBe(target);
    expect(within(target).getByText('North')).toBeOnTheScreen();
    expect(hasFocusRing()).toBe(true);
  }
  await mounted.rerender(themed(row(false, false), settings));
  expect(link()).toBe(target);
  expect(hasFocusRing()).toBe(true);
  await fireEvent(target, 'accessibilityTap');
  expect(navigate.mock.calls).toEqual([['/north']]);
});

it('S16 keeps the edited primary caption and link focus when a secondary action appears', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const remove = jest.fn();
  const preview = jest.fn();
  const navigate = jest.fn();
  const ring = '#7458d4';
  const settings = { ...theme, onNavigate: navigate, tokens: { 'ki-focus-ring-color': ring } };
  function Draft() {
    const [revision, edit] = useState(0);
    return (
      <Text
        onPress={() => {
          edit(revision + 1);
        }}
      >
        Draft {revision}
      </Text>
    );
  }
  const row = (secondary: boolean) => (
    <KiListItem
      href="/draft"
      secondary={
        secondary && (
          <Pressable role="button" onPress={preview}>
            <Text>Preview</Text>
          </Pressable>
        )
      }
      end={
        <Pressable role="button" onPress={remove}>
          <Text>Remove</Text>
        </Pressable>
      }
    >
      <Draft />
    </KiListItem>
  );
  const view = await renderThemed(row(false), settings);
  const target = screen.getByRole('link');
  await fireEvent.press(screen.getByText('Draft 0'));
  await fireEvent(target, 'focus');
  await view.rerender(themed(row(true), settings));
  expect(screen.getByRole('link')).toBe(target);
  expect(screen.getByText('Draft 1')).toBeOnTheScreen();
  expect(hosts('View').some((host) => styles(host).borderColor === ring)).toBe(true);
  await userEvent.setup().press(screen.getByRole('button', { name: 'Preview' }));
  await userEvent.setup().press(screen.getByRole('button', { name: 'Remove' }));
  expect(preview).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
  await view.rerender(themed(row(false), settings));
  expect(screen.getByText('Draft 1')).toBeOnTheScreen();
});

it('S14 exposes secondary text once when it is beside an independent action', async () => {
  const preview = jest.fn();
  const navigate = jest.fn();
  await renderThemed(
    <KiListItem
      href="/north"
      secondary={
        <>
          <Text>North district</Text>
          <Pressable role="button" onPress={preview}>
            <Text>Preview</Text>
          </Pressable>
        </>
      }
    >
      North
    </KiListItem>,
    { ...theme, onNavigate: navigate },
  );
  const link = screen.getByRole('link', { name: 'North' });
  expect(link.props.accessibilityHint).toBeUndefined();
  expect(screen.getByText('North district')).toBeOnTheScreen();
  await userEvent.setup().press(screen.getByRole('button', { name: 'Preview' }));
  expect(preview).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
});

it('S14 names a generated link from its caption rather than its selection value', async () => {
  function Caption({ children }: { children: string }) {
    return <Text>{children}</Text>;
  }
  function OpaqueCaption() {
    return <Text>South</Text>;
  }
  const navigate = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem href="/north" value="north-001">
        <Caption>North</Caption>
      </KiListItem>
      <KiListItem href="/south" value="south-001">
        <OpaqueCaption />
      </KiListItem>
    </KiList>,
    { ...theme, onNavigate: navigate },
  );
  await userEvent.setup().press(screen.getByRole('link', { name: 'North' }));
  await userEvent.setup().press(screen.getByRole('link', { name: 'South' }));
  expect(navigate.mock.calls).toEqual([['/north'], ['/south']]);
});

it.each(['button', 'link', 'switch', 'composed'] as const)(
  'S12 isolates passive trailing touches and enabled and disabled %s actions',
  async (kind) => {
    const remove = jest.fn();
    const disabledPress = jest.fn<() => void>();
    const onNavigate = jest.fn();
    function Badge() {
      return (
        <View testID="passive-badge">
          <Text>New</Text>
        </View>
      );
    }
    function ComposedRemove() {
      return (
        <Pressable testID="blocked" disabled onPress={disabledPress} role="button">
          <Text>Disabled Remove</Text>
        </Pressable>
      );
    }
    const direct =
      kind === 'switch' ? (
        <Switch testID="blocked" disabled onValueChange={disabledPress} />
      ) : (
        <Pressable
          testID="blocked"
          disabled={kind === 'button'}
          aria-disabled
          role={kind === 'composed' ? 'button' : kind}
          onPress={disabledPress}
        >
          <Text>Disabled Remove</Text>
        </Pressable>
      );
    await renderThemed(
      <KiList>
        <KiListItem
          href="/north"
          end={
            <>
              <Badge />
              <Pressable role="button" onPress={remove}>
                <Text>Remove</Text>
              </Pressable>
              <View>{kind === 'composed' ? <ComposedRemove /> : direct}</View>
            </>
          }
        >
          <Text testID="row-body">North</Text>
        </KiListItem>
      </KiList>,
      { ...theme, onNavigate },
    );
    const user = userEvent.setup();
    await user.press(screen.getByTestId('row-body'));
    expect(onNavigate.mock.calls).toEqual([['/north']]);
    await user.press(screen.getByText('Remove'));
    expect(remove).toHaveBeenCalledTimes(1);
    await user.press(screen.getByTestId('blocked'));
    expect(disabledPress).not.toHaveBeenCalled();
    expect(onNavigate).toHaveBeenCalledTimes(1);
    await user.press(screen.getByTestId('passive-badge'));
    expect(onNavigate.mock.calls).toEqual([['/north']]);
  },
);

it.each(['direct', 'composed'] as const)(
  'S12 S15 retains the state of a %s action caption when disabling and re-enabling',
  async (kind) => {
    const activate = jest.fn();
    const navigate = jest.fn();
    function Caption() {
      const [draft, setDraft] = useState(0);
      return (
        <Text
          onPress={() => {
            setDraft((current) => current + 1);
          }}
        >
          Draft {draft}
        </Text>
      );
    }
    const row = (disabled: boolean) => {
      const action = (
        <Pressable role="button" disabled={disabled} onPress={activate} testID="draft-action">
          <Caption />
        </Pressable>
      );
      return (
        <KiListItem
          href="/north"
          end={
            kind === 'composed' ? (
              <KiListItemAction disabled={disabled}>{action}</KiListItemAction>
            ) : (
              action
            )
          }
        >
          North
        </KiListItem>
      );
    };
    const settings = { ...theme, onNavigate: navigate };
    const mounted = await renderThemed(row(false), settings);
    await fireEvent.press(screen.getByText('Draft 0'));
    expect(screen.getByText('Draft 1')).toBeOnTheScreen();
    await mounted.rerender(themed(row(true), settings));
    expect(screen.getByText('Draft 1')).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByTestId('draft-action'));
    expect(activate).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    await mounted.rerender(themed(row(false), settings));
    expect(screen.getByText('Draft 1')).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByTestId('draft-action'));
    expect(activate).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  },
);

it('S11 keeps an accessibility-hidden trailing action touchable beside a link', async () => {
  const remove = jest.fn();
  const onNavigate = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem
        href="/north"
        end={
          <Pressable testID="remove" aria-hidden onPress={remove}>
            <Text>Remove</Text>
          </Pressable>
        }
      >
        North
      </KiListItem>
    </KiList>,
    { ...theme, onNavigate },
  );
  await fireEvent.press(screen.getByTestId('remove', { includeHiddenElements: true }));
  expect(remove).toHaveBeenCalledTimes(1);
  expect(onNavigate).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('link', { name: 'North' }));
  expect(onNavigate.mock.calls).toEqual([['/north']]);
});

it.each([
  ['ios', 'North'],
  ['android', 'North'],
  [
    'ios',
    <View>
      <Text>North</Text>
    </View>,
  ],
  [
    'android',
    <View>
      <Text>North</Text>
    </View>,
  ],
] as const)(
  'S14 groups a linked caption into one accessibility element on %s (%#)',
  async (os, caption) => {
    jest.replaceProperty(Platform, 'OS', os);
    for (const withAction of [false, true]) {
      const view = await renderThemed(
        <KiListItem
          href="/north"
          end={
            withAction ? (
              <Pressable role="button" onPress={jest.fn()}>
                <Text>Remove</Text>
              </Pressable>
            ) : undefined
          }
        >
          {caption}
        </KiListItem>,
        theme,
      );
      const link = screen.getByRole('link', { name: 'North' });
      expect(screen.getAllByRole('link')).toEqual([link]);
      expect(within(link).getByText('North', { includeHiddenElements: true })).toBeOnTheScreen();
      if (withAction) {
        expect(screen.getByRole('button', { name: 'Remove' })).toBeOnTheScreen();
        expect(within(link).queryByRole('button')).toBeNull();
      }
      await view.unmount();
    }
  },
);

it('S5 S6 projects host changes silently on the mounted list and never selects on focus', async () => {
  const onKiChange = jest.fn();
  const entries = [
    <KiListItem key="north" value="north" selected>
      North
    </KiListItem>,
    <KiListItem key="central" disabled>
      Central
    </KiListItem>,
    <KiListItem key="south" value="south">
      South
    </KiListItem>,
  ];
  const render = (value?: string | null) =>
    themed(
      <KiList
        selection="single"
        label="Regions"
        {...(value === undefined ? {} : { value })}
        onKiChange={onKiChange}
      >
        {entries}
      </KiList>,
      theme,
    );
  const view = await renderThemed(
    <KiList selection="single" label="Regions" onKiChange={onKiChange}>
      {entries}
    </KiList>,
    theme,
  );
  expect(
    screen
      .getAllByRole('radio')
      .filter((row) => row.props.focusable)
      .map((row) => row.props.accessibilityLabel),
  ).toEqual(['North', 'South']);
  expect(state(option('North')).checked).toBe(true);
  await fireEvent(option('South'), 'focus');
  expect(state(option('North')).checked).toBe(true);
  await view.rerender(render(null));
  expect(state(option('North')).checked).toBe(false);
  await view.rerender(render('south'));
  expect(state(option('South')).checked).toBe(true);
  expect(onKiChange).not.toHaveBeenCalled();
});

it('keeps duplicate values distinct through reordering and announces newly mounted rows', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speak = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined);
  const alpha = (
    <KiListItem key="alpha" value="duplicate">
      Alpha
    </KiListItem>
  );
  const beta = (
    <KiListItem key="beta" value="duplicate">
      Beta
    </KiListItem>
  );
  const onKiChange = jest.fn();
  const render = (rows: readonly React.ReactNode[]) => (
    <KiList selection="single" label="Regions" onKiChange={onKiChange}>
      {rows}
    </KiList>
  );
  const view = await renderThemed(render([alpha, beta]), theme);
  expect(speak).not.toHaveBeenCalled();
  await userEvent.setup().press(option('Beta'));
  expect(state(option('Alpha')).checked).toBe(false);
  await view.rerender(
    themed(render([beta, alpha, <KiListItem key="gamma">Gamma</KiListItem>]), theme),
  );
  expect(state(option('Beta')).checked).toBe(true);
  expect(state(option('Alpha')).checked).toBe(false);
  expect(speak.mock.calls).toEqual([['Gamma', { queue: true }]]);
  expect(onKiChange.mock.calls).toEqual([[{ value: 'duplicate' }]]);
});

it('S5 clears authored multiple choices with an explicit empty array on the same list', async () => {
  const change = jest.fn();
  const rows = <KiListItem selected>North</KiListItem>;
  const view = await renderThemed(
    <KiList selection="multiple" label="Regions" onKiChange={change}>
      {rows}
    </KiList>,
    theme,
  );
  expect(state(option('North')).checked).toBe(true);
  await view.rerender(
    themed(
      <KiList selection="multiple" label="Regions" value={[]} onKiChange={change}>
        {rows}
      </KiList>,
      theme,
    ),
  );
  expect(state(option('North')).checked).toBe(false);
  expect(change).not.toHaveBeenCalled();
});

it.each([
  { name: 'Remove', text: 'Remove', explicit: undefined, wrapped: true },
  { name: 'Remove', text: 'Remove', explicit: undefined, wrapped: true, passive: true },
  { name: 'Remove', text: 'Remove', explicit: undefined, skipWrapper: true },
  { name: 'Remove', text: 'Remove', explicit: undefined, scroll: true },
  { name: 'North', text: undefined, explicit: undefined },
  { name: 'Remove region', text: 'Remove', explicit: 'Remove region' },
])(
  'S10 keeps nested and hidden text out of the trailing name $name',
  async ({ name, text, explicit, wrapped, passive, skipWrapper, scroll }) => {
    const remove = jest.fn();
    const LabelWrapper = scroll ? ScrollView : View;
    const button = (
      <Pressable
        key="remove"
        role="button"
        accessibilityLabel={explicit ?? (skipWrapper || scroll ? text : undefined)}
        onPress={remove}
      >
        {skipWrapper || scroll ? (
          <LabelWrapper
            role="none"
            importantForAccessibility={skipWrapper ? 'no' : undefined}
            accessibilityLabel={skipWrapper ? 'Decorative wrapper' : undefined}
          >
            {text && <Text>{text}</Text>}
          </LabelWrapper>
        ) : (
          text && <Text>{text}</Text>
        )}
        <View accessibilityElementsHidden accessibilityLabel="Decorative preview" />
        <View>
          <Text accessibilityRole="link" onPress={jest.fn()}>
            Preview
          </Text>
        </View>
      </Pressable>
    );
    const trailing = passive ? <View testID="trailing-layout">{button}</View> : button;
    await renderThemed(
      <KiList>
        <KiListItem
          end={wrapped ? <>{[null, <Fragment key="trailing">{trailing}</Fragment>]}</> : trailing}
        >
          North
        </KiListItem>
      </KiList>,
      theme,
    );
    if (passive) expect(screen.getByTestId('trailing-layout')).toBeOnTheScreen();
    const control = screen.getByRole('button', { name });
    await fireEvent.press(control);
    expect(remove).toHaveBeenCalledTimes(1);
  },
);

it.each([{ style: { display: 'none' } as const }, { accessibilityElementsHidden: true }])(
  'S10 names the sole visible trailing action beside a hidden sibling %#',
  async (hidden) => {
    const remove = jest.fn();
    await renderThemed(
      <KiList>
        <KiListItem
          end={
            <>
              <Pressable role="button" onPress={remove}>
                <Text>Remove</Text>
                <Text accessibilityRole="link" onPress={jest.fn()}>
                  Preview
                </Text>
              </Pressable>
              <View {...hidden}>
                <Pressable role="button" onPress={jest.fn()}>
                  <Text>Archive</Text>
                </Pressable>
              </View>
            </>
          }
        >
          North
        </KiListItem>
      </KiList>,
      theme,
    );
    expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    expect(remove).toHaveBeenCalledTimes(1);
  },
);
