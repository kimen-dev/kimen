// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent, within } from '@testing-library/react-native';
import { Fragment } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-list-item';
import { renderThemed, state, themed } from './support.js';

const theme = { groups: [tokens, item] };
const option = (name: string) => screen.getByLabelText(name);

it('S12 routes touches from the passive badge and row body while the action handles its own tap', async () => {
  const remove = jest.fn();
  const onNavigate = jest.fn();
  function Badge() {
    return (
      <View testID="passive-badge">
        <Text>New</Text>
      </View>
    );
  }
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
          </>
        }
      >
        <Text testID="row-body">North</Text>
      </KiListItem>
    </KiList>,
    { ...theme, onNavigate },
  );
  // Dispatch each hit to its target along the native responder ancestry.
  await fireEvent.press(screen.getByTestId('passive-badge'), {
    nativeEvent: { pageX: 152, pageY: 24 },
  });
  expect(onNavigate.mock.calls).toEqual([['/north']]);
  await fireEvent.press(screen.getByTestId('row-body'), {
    nativeEvent: { pageX: 30, pageY: 24 },
  });
  expect(onNavigate.mock.calls).toEqual([['/north'], ['/north']]);
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }), {
    nativeEvent: { pageX: 208, pageY: 24 },
  });
  expect(remove).toHaveBeenCalledTimes(1);
  expect(onNavigate).toHaveBeenCalledTimes(2);
});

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

it.each(['ios', 'android'] as const)(
  'S14 groups a linked caption into one accessibility element on %s',
  async (os) => {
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
          North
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
