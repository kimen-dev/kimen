import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';
import {
  computeAccessibleName,
  computeAriaChecked,
  computeAriaValue,
  getRole,
  isAccessibilityElement,
  isHiddenFromAccessibility,
} from '@testing-library/react-native/dist/helpers/accessibility';
import { Fragment, Suspense, use, useState } from 'react';
import type { ReactElement } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';

import { KiChip } from '@kimen/react-native/ki-chip';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { KiList } from '@kimen/react-native/ki-list';
import * as listItem from '@kimen/react-native/ki-list-item';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiMessage } from '@kimen/react-native/ki-message';
import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';
import { KiOption } from '@kimen/react-native/ki-option';
import * as paginationEntry from '@kimen/react-native/ki-pagination';
import { KiProgress } from '@kimen/react-native/ki-progress';
import { KiPromptInput } from '@kimen/react-native/ki-prompt-input';
import { KiSelect } from '@kimen/react-native/ki-select';
import { announce, reducedMotionTheme, renderThemed, themed } from './support.js';
import { markdownGroups } from './message-support.js';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as button_group } from '@kimen/react-native/theme/onmars/ki-button-group';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as combobox } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as copy_button } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as icon_button } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as list_item } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as mobile_nav } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as mobile_nav_item } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';
import { tokens as option } from '@kimen/react-native/theme/onmars/ki-option';
import { tokens as pagination } from '@kimen/react-native/theme/onmars/ki-pagination';
import { tokens as progress } from '@kimen/react-native/theme/onmars/ki-progress';
import { tokens as prompt_input } from '@kimen/react-native/theme/onmars/ki-prompt-input';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

import { KiBadge } from '@kimen/react-native/ki-badge';
import { KiCard } from '@kimen/react-native/ki-card';
import { KiCodeBlock } from '@kimen/react-native/ki-code-block';
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { KiFab } from '@kimen/react-native/ki-fab';
import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { KiFilterBar } from '@kimen/react-native/ki-filter-bar';
import { KiForm, useKiFormField } from '@kimen/react-native/ki-form';
import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { KiTranscript } from '@kimen/react-native/ki-transcript';
import { KiUserMenu } from '@kimen/react-native/ki-user-menu';
import { KiWizard } from '@kimen/react-native/ki-wizard';
import { KiWizardStep } from '@kimen/react-native/ki-wizard-step';
import { TestGenUiView as KiGenUiView } from './genui-support.js';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as chip_group } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { tokens as code_block } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as conversation_list } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as divider } from '@kimen/react-native/theme/onmars/ki-divider';
import { tokens as fab } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fab_menu } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fab_menu_item } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as filter_bar } from '@kimen/react-native/theme/onmars/ki-filter-bar';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menu_group } from '@kimen/react-native/theme/onmars/ki-menu-group';
import { tokens as menu_item } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { tokens as note } from '@kimen/react-native/theme/onmars/ki-note';
import { tokens as search } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as search_suggestion } from '@kimen/react-native/theme/onmars/ki-search-suggestion';
import { tokens as segmented_control } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { tokens as toolbar } from '@kimen/react-native/theme/onmars/ki-toolbar';
import { tokens as transcript } from '@kimen/react-native/theme/onmars/ki-transcript';
import { tokens as user_menu } from '@kimen/react-native/theme/onmars/ki-user-menu';
import { tokens as wizard } from '@kimen/react-native/theme/onmars/ki-wizard';
import { tokens as wizard_step } from '@kimen/react-native/theme/onmars/ki-wizard-step';

const { KiListItem, KiListItemAction } = listItem;
const { KiPagination, usePaginationSlotPresence } = paginationEntry;
const groups = [
  ...new Set([
    ...markdownGroups,
    button,
    button_group,
    chip,
    combobox,
    copy_button,
    form,
    icon,
    icon_button,
    list,
    list_item,
    mobile_nav,
    mobile_nav_item,
    option,
    pagination,
    progress,
    prompt_input,
    select,
    spinner,
    avatar,
    badge,
    card,
    chip_group,
    code_block,
    conversation_list,
    divider,
    fab,
    fab_menu,
    fab_menu_item,
    filter_bar,
    input,
    menu,
    menu_group,
    menu_item,
    note,
    search,
    search_suggestion,
    segmented_control,
    toolbar,
    transcript,
    user_menu,
    wizard,
    wizard_step,
  ]),
];

interface Observation {
  submittedValue?: unknown;
  accessibleName?: unknown;
  searchText?: unknown;
  displayedClosed?: unknown;
  displayedOpen?: unknown;
  readingTargets?: unknown;
  press?: unknown;
}
const results: Record<string, Observation> = {};

function targets(root = screen.container) {
  return root.queryAll((node) => !isHiddenFromAccessibility(node) && isAccessibilityElement(node));
}

function reading(root?: TestInstance) {
  return targets(root).flatMap((node) => {
    const name = computeAccessibleName(node);
    if (!name) return [];
    for (let parent = node.parent; parent; parent = parent.parent) {
      // A caption grouped by a native link or option is read as part of that target.
      if (getRole(node) === 'text' && isAccessibilityElement(parent)) return [];
    }
    return [{ role: getRole(node), name }];
  });
}

function display(root = screen.container) {
  function hidden(node: TestInstance) {
    return StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>)?.display === 'none';
  }
  function runs(node: TestInstance): string {
    if (hidden(node)) return '';
    return node.children.map((child) => (typeof child === 'string' ? child : runs(child))).join('');
  }
  return root
    .queryAll((node) => {
      if (node.type !== 'Text' || hidden(node)) return false;
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === 'Text' || hidden(parent)) return false;
      }
      return true;
    })
    .map(runs)
    .filter(Boolean);
}

function mount(view: ReactElement, onNavigate?: (href: string) => void) {
  return renderThemed(view, {
    groups,
    theme: reducedMotionTheme,
    ...(onNavigate ? { onNavigate } : {}),
  });
}
function frame(view: ReactElement) {
  return themed(view, { groups, theme: reducedMotionTheme });
}

const cases: { example: string; observe: () => Promise<Observation> }[] = [];
function example(name: string, observe: () => Promise<Observation>) {
  cases.push({ example: name, observe });
}

for (const [kind, caption, secondary, saved] of [
  ['secondary-only', undefined, 'North', ''],
  [
    'hidden-suffix',
    <Text>
      North<Text aria-hidden> (ID)</Text>
    </Text>,
    undefined,
    'North (ID)',
  ],
  [
    'passive-caption',
    <View>
      <Text>North</Text>
    </View>,
    undefined,
    'North',
  ],
] as const) {
  example(`ListItem ${kind} value`, async () => {
    const change = jest.fn();
    const row = (value: string | null) => (
      <KiList selection="single" value={value} onKiChange={change}>
        <KiListItem secondary={secondary}>{caption}</KiListItem>
      </KiList>
    );
    const view = await mount(row(saved));
    const option = screen.getByRole('radio');
    const before = computeAriaChecked(option);
    const displayedClosed = display();
    const accessibleName = computeAccessibleName(option);
    await view.rerender(frame(row(null)));
    await fireEvent.press(screen.getByRole('radio'));
    return { submittedValue: change.mock.calls, accessibleName, displayedClosed, press: before };
  });
}
function PassiveBadge() {
  return (
    <View testID="badge">
      <Text>New</Text>
    </View>
  );
}
function Label() {
  return <Text>Acme Corporation</Text>;
}
function Caption({ children }: { children: string }) {
  return <Text>{children}</Text>;
}
function Textless() {
  return null;
}
function DisabledAction({ press }: { press: () => void }) {
  return (
    <Pressable disabled onPress={press} testID="disabled">
      <Text>Disabled Remove</Text>
    </Pressable>
  );
}
for (const os of ['ios', 'android'] as const) {
  for (const [captionStyle, caption] of [
    ['plain', 'North'],
    [
      'View',
      <View>
        <Text>North</Text>
      </View>,
    ],
  ] as const) {
    example(`ListItem ${captionStyle} caption and trailing responders on ${os}`, async () => {
      jest.replaceProperty(Platform, 'OS', os);
      const navigate = jest.fn();
      const remove = jest.fn();
      const disabled = jest.fn();
      await mount(
        <KiListItem
          href="/north"
          end={
            <>
              <PassiveBadge />
              <Pressable role="button" onPress={remove}>
                <Text>Remove</Text>
              </Pressable>
              <DisabledAction press={disabled} />
            </>
          }
        >
          {caption}
        </KiListItem>,
        navigate,
      );
      const readingTargets = reading();
      const displayedClosed = display();
      const press = [];
      for (const query of [
        () => screen.getByText('North'),
        () => screen.getByTestId('badge'),
        () => screen.getByRole('button', { name: 'Remove' }),
        () => screen.getByTestId('disabled'),
      ]) {
        navigate.mockClear();
        remove.mockClear();
        disabled.mockClear();
        await userEvent.setup().press(query());
        press.push({
          navigate: navigate.mock.calls,
          remove: remove.mock.calls.length,
          disabled: disabled.mock.calls.length,
        });
      }
      return { displayedClosed, readingTargets, press };
    });
  }
}
example('ListItem link host survives a badge and an independent trailing action', async () => {
  const navigate = jest.fn();
  const remove = jest.fn();
  const row = (
    badge: boolean,
    trailing: boolean,
    Caption: typeof Text | typeof View | typeof ScrollView = Text,
  ) => (
    <KiListItem
      href="/north"
      start={badge ? <PassiveBadge /> : undefined}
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
  const settings = { groups, theme: reducedMotionTheme, onNavigate: navigate };
  const rendered = await renderThemed(row(false, false), settings);
  const link = () => screen.getByRole('link');
  const original = link();
  await rendered.rerender(themed(row(true, false), settings));
  const stableWithBadge = link() === original;
  await rendered.rerender(themed(row(false, true), settings));
  const stableWithAction = link() === original;
  await userEvent.setup().press(screen.getByRole('button', { name: 'Remove' }));
  const composed = link();
  const stableWithWrapper = [];
  const wrapperNames = [];
  for (const Caption of [View, ScrollView, Text]) {
    await rendered.rerender(themed(row(false, true, Caption), settings));
    stableWithWrapper.push(link() === composed);
    wrapperNames.push(computeAccessibleName(link()));
  }
  await rendered.rerender(themed(row(false, false), settings));
  const stableAfterRemoval = link() === original;
  await fireEvent(link(), 'accessibilityTap');
  return {
    accessibleName: wrapperNames,
    readingTargets: { stableWithBadge, stableWithAction, stableAfterRemoval, stableWithWrapper },
    press: { remove: remove.mock.calls.length, navigate: navigate.mock.calls },
  };
});

example('ListItem dense link target beside a trailing action', async () => {
  const remove = jest.fn();
  const navigate = jest.fn();
  await mount(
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
    </KiListItem>,
    navigate,
  );
  const target = screen.getByRole('link', { name: 'North' });
  const { minWidth, minHeight } =
    StyleSheet.flatten(target.props.style as StyleProp<ViewStyle>) ?? {};
  await userEvent.setup().press(screen.getByRole('button', { name: 'Remove' }));
  await fireEvent(target, 'accessibilityTap');
  return {
    readingTargets: { minWidth, minHeight },
    press: { remove: remove.mock.calls.length, navigate: navigate.mock.calls },
  };
});

for (const kind of ['direct', 'composed'] as const) {
  example(`ListItem ${kind} action keeps its caption state when disabled`, async () => {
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
            kind === 'composed' && Object.hasOwn(listItem, 'KiListItemAction') ? (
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
    const settings = { groups, theme: reducedMotionTheme, onNavigate: navigate };
    const mounted = await renderThemed(row(false), settings);
    await fireEvent.press(screen.getByText('Draft 0'));
    const edited = display();
    await mounted.rerender(themed(row(true), settings));
    const disabled = display();
    await userEvent.setup().press(screen.getByTestId('draft-action'));
    const blocked = activate.mock.calls.length;
    await mounted.rerender(themed(row(false), settings));
    const enabled = display();
    await userEvent.setup().press(screen.getByTestId('draft-action'));
    return {
      displayedClosed: { edited, disabled, enabled },
      press: { blocked, activated: activate.mock.calls.length, navigate: navigate.mock.calls },
    };
  });
}
for (const [kind, end] of [
  [
    'plain spans',
    <>
      <Text>Re</Text>
      <Text>move</Text>
    </>,
  ],
  [
    'wrapper a11y no',
    <View importantForAccessibility="no">
      <Text>Remove</Text>
    </View>,
  ],
  [
    'ScrollView explicit name',
    <ScrollView>
      <Text>Remove</Text>
    </ScrollView>,
  ],
  ['hidden sibling', <Text>Remove</Text>],
] as const) {
  example(`ListItem name with ${kind}`, async () => {
    const name =
      kind === 'wrapper a11y no' || kind === 'ScrollView explicit name'
        ? 'Remove region'
        : undefined;
    const button = (
      <Pressable
        key="remove"
        role="button"
        {...(name === undefined ? {} : { accessibilityLabel: name })}
      >
        {end}
        <Pressable role="button">
          <Text>Preview</Text>
        </Pressable>
      </Pressable>
    );
    await mount(
      <KiListItem
        end={
          new Set([
            button,
            <View key="hidden" style={{ display: 'none' }}>
              <Pressable role="button" />
            </View>,
          ])
        }
      >
        North
      </KiListItem>,
    );
    return {
      accessibleName: screen.getAllByRole('button').map((node) => computeAccessibleName(node)),
      displayedClosed: display(),
    };
  });
}

for (const Picker of [KiSelect, KiCombobox]) {
  const component = Picker === KiSelect ? 'Select' : 'Combobox';
  for (const [kind, value, label, name, children, query] of [
    ['plain', 'acme', undefined, undefined, 'Acme', 'Acme'],
    [
      'adjacent spans',
      'acme',
      undefined,
      undefined,
      <>
        <Text>Ac</Text>
        <Text>me</Text>
      </>,
      'Acme',
    ],
    [
      'label and authored caption',
      'acme',
      'Acme Europe',
      'Acme headquarters',
      <Text>Acme EU</Text>,
      'Europe',
    ],
    [
      'passive wrapper',
      'acme',
      undefined,
      undefined,
      <View>
        <Text>Acme</Text>
      </View>,
      'Acme',
    ],
    [
      'hidden suffix',
      undefined,
      undefined,
      undefined,
      <Text>
        Acme<Text style={{ display: 'none' }}> (ID)</Text>
      </Text>,
      'Acme',
    ],
    [
      'a11y hidden',
      'acme',
      undefined,
      undefined,
      <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        Acme
      </Text>,
      'Acme',
    ],
    ['conditional empty', 'acme', undefined, undefined, <Fragment>{false}</Fragment>, 'acme'],
    ['label-only', undefined, 'Acme', 'Acme headquarters', undefined, 'Acme'],
    ['custom caption', 'acme', 'Acme', 'Acme headquarters', <Label />, 'Acme'],
    [
      'custom caption with authored text',
      'company-001',
      undefined,
      undefined,
      <Caption>Acme Corporation</Caption>,
      'Acme',
    ],
    ['explicit empty', '', undefined, undefined, 'No company', 'No company'],
  ] as const) {
    example(`${component} ${kind}`, async () => {
      const change = jest.fn();
      await mount(
        <Picker label="Company" onChange={change}>
          <KiOption
            value={value}
            {...(label === undefined ? {} : { label })}
            {...(name === undefined ? {} : { accessibilityLabel: name })}
          >
            {children}
          </KiOption>
        </Picker>,
      );
      const field = () => screen.getByRole('combobox');
      if (Picker === KiSelect) await fireEvent.press(field());
      else await fireEvent.changeText(field(), query);
      const row = screen.queryByRole('option');
      let searchText: unknown = { query, found: row !== null };
      if (Picker === KiSelect) {
        const input = screen.getByDisplayValue('');
        await fireEvent.changeText(input, query);
        searchText = { query, accepted: input.props.value };
      }
      const displayedOpen = row && display(row);
      const accessibleName = row && (computeAccessibleName(row) ?? null);
      const readingTargets = reading();
      if (row) await fireEvent.press(row);
      const closed = screen
        .queryAllByRole('combobox')
        .find(({ props }) => props.autoFocus !== true);
      return {
        submittedValue: change.mock.calls,
        accessibleName,
        searchText,
        displayedOpen,
        displayedClosed: {
          input: closed?.props.value ?? null,
          caption: closed && display(closed),
          spokenValue: closed ? (computeAriaValue(closed).text ?? null) : null,
        },
        readingTargets,
        press: change.mock.calls.length,
      };
    });
  }
}
for (const [component, Picker] of [
  ['Select', KiSelect],
  ['Combobox', KiCombobox],
] as const) {
  for (const description of [undefined, 'No preference']) {
    example(
      `${component} ${description ? 'description-only' : 'blank'} option with omitted value`,
      async () => {
        const change = jest.fn();
        await mount(
          <Picker label="Company" onChange={change}>
            <KiOption {...(description === undefined ? {} : { description })} />
          </Picker>,
        );
        const open = () =>
          fireEvent(screen.getByRole('combobox'), component === 'Select' ? 'press' : 'focus');
        await open();
        const row = screen.queryByRole('option');
        const displayedOpen = row && display(row);
        if (row) {
          await fireEvent.press(row);
          await open();
        }
        return {
          displayedOpen,
          submittedValue: change.mock.calls,
          press: screen.queryByRole('option', { selected: true }) !== null,
        };
      },
    );
  }
}

example('Select custom caption with omitted value', async () => {
  const change = jest.fn();
  await mount(
    <KiSelect label="Company" onChange={change}>
      <KiOption>
        <Label />
      </KiOption>
    </KiSelect>,
  );
  const field = () => screen.getByRole('combobox');
  await fireEvent.press(field());
  const row = screen.queryByRole('option');
  const displayedOpen = row && display(row);
  const accessibleName = row && computeAccessibleName(row);
  const readingTargets = reading();
  if (row) await fireEvent.press(row);
  return {
    submittedValue: change.mock.calls,
    accessibleName,
    displayedOpen,
    displayedClosed: display(field()),
    readingTargets,
  };
});

example('Combobox controlled clear and empty choice restoration', async () => {
  const view = (value: string | string[]) => (
    <KiCombobox label="Company" value={value}>
      <KiOption value="acme">Acme</KiOption>
      <KiOption value="">No company</KiOption>
    </KiCombobox>
  );
  const rendered = await mount(view('acme'));
  const field = () => screen.getByRole('combobox').props.value;
  const displayedClosed = [field()];
  await rendered.rerender(frame(view('')));
  displayedClosed.push(field());
  await rendered.rerender(frame(view([''])));
  displayedClosed.push(field());
  return { displayedClosed };
});

example('Combobox controlled empty choice echo and clear', async () => {
  const change = jest.fn();
  function Picker() {
    const [value, setValue] = useState<string | string[]>('acme');
    return (
      <View>
        <KiCombobox
          label="Company"
          value={value}
          onChange={(detail) => {
            change(detail);
            setValue(detail.value);
          }}
        >
          <KiOption value="acme">Acme</KiOption>
          <KiOption value="">No company</KiOption>
        </KiCombobox>
        <Text
          onPress={() => {
            setValue([]);
          }}
        >
          Clear company
        </Text>
      </View>
    );
  }
  await mount(<Picker />);
  const field = () => screen.getByRole('combobox');
  await fireEvent(field(), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'No company' }));
  const echoed = field().props.value as string;
  await fireEvent(field(), 'focus');
  const selected = screen.queryByRole('option', { name: 'No company', selected: true }) !== null;
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await fireEvent.press(screen.getByText('Clear company'));
  return {
    submittedValue: change.mock.calls,
    displayedClosed: { echoed, cleared: field().props.value as string },
    press: selected,
  };
});

example('Combobox controlled empty choice after a delayed echo', async () => {
  const change = jest.fn();
  const picker = (value: string | string[], saving = false) => (
    <>
      <KiCombobox label="Company" value={value} onChange={change}>
        <KiOption value="acme">Acme</KiOption>
        <KiOption value="">No company</KiOption>
      </KiCombobox>
      {saving && <Text>Saving choice</Text>}
    </>
  );
  const view = await mount(picker(['acme']));
  const field = () => screen.getByRole('combobox');
  await fireEvent(field(), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'No company' }));
  await view.rerender(frame(picker(['acme'], true)));
  const waiting = field().props.value as string;
  await view.rerender(frame(picker('')));
  const echoed = field().props.value as string;
  await fireEvent(field(), 'focus');
  const selected = screen.queryByRole('option', { name: 'No company', selected: true }) !== null;
  return {
    displayedClosed: { waiting, echoed },
    submittedValue: change.mock.calls,
    press: selected,
  };
});

example('Combobox empty choice acknowledged during an options refresh', async () => {
  const change = jest.fn();
  const picker = (value: string, loading = false) => (
    <KiCombobox label="Company" value={value} loading={loading} onChange={change}>
      {!loading && <KiOption value="acme">Acme</KiOption>}
      {!loading && <KiOption value="">No company</KiOption>}
    </KiCombobox>
  );
  const view = await mount(picker('acme'));
  const field = () => screen.getByRole('combobox');
  await fireEvent(field(), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'No company' }));
  await view.rerender(frame(picker('', true)));
  const loadingValue = field().props.value as string;
  await view.rerender(frame(picker('')));
  const restored = field().props.value as string;
  await fireEvent(field(), 'focus');
  return {
    displayedClosed: { loadingValue, restored },
    submittedValue: change.mock.calls,
    press: screen.queryByRole('option', { name: 'No company', selected: true }) !== null,
  };
});

for (const [kind, caption, label, accessibilityLabel] of [
  [
    'adjacent runs',
    <>
      <Text>AC</Text>
      <Text>ME</Text>
    </>,
    undefined,
    undefined,
  ],
  [
    'authored whitespace',
    <>
      <Text>AC </Text>
      <Text>ME</Text>
    </>,
    undefined,
    undefined,
  ],
  [
    'explicit name',
    <View>
      <Text>Visible</Text>
    </View>,
    'Caption',
    'Spoken name',
  ],
  ['opaque empty', <Textless />, undefined, undefined],
] as const) {
  example(`Chip ${kind}`, async () => {
    const remove = jest.fn<NonNullable<Parameters<typeof KiChip>[0]['onKiRemove']>>();
    await mount(
      <KiChip
        type="input"
        value="company"
        removable
        onKiRemove={remove}
        {...(label === undefined ? {} : { label })}
        {...(accessibilityLabel === undefined ? {} : { accessibilityLabel })}
      >
        {caption}
      </KiChip>,
    );
    const button = screen.queryAllByRole('button').at(-1);
    const displayedClosed = display();
    const accessibleName = button && computeAccessibleName(button);
    if (button) await fireEvent.press(button);
    return {
      accessibleName: accessibleName ?? null,
      displayedClosed,
      submittedValue: remove.mock.calls,
    };
  });
  example(`CopyButton ${kind}`, async () => {
    const write = jest.fn<(text: string) => void>();
    await mount(
      <KiCopyButton
        value="clipboard value"
        writeClipboard={write}
        {...(label === undefined ? {} : { label })}
        {...(accessibilityLabel === undefined ? {} : { accessibilityLabel })}
      >
        {caption}
      </KiCopyButton>,
    );
    const button = screen.getByRole('button');
    const result = {
      accessibleName: computeAccessibleName(button) ?? null,
      displayedClosed: display(),
    };
    await fireEvent.press(button);
    return { ...result, press: write.mock.calls };
  });
}

for (const [kind, child, announcement] of [
  ['literal Markdown punctuation', 'Show **exactly** as typed', undefined],
  ['reusable iterable', new Set(['Build', 'ready']), undefined],
  [
    'opaque hidden content',
    <View aria-hidden>
      <Label />
    </View>,
    undefined,
  ],
  [
    'explicit announcement',
    <Suspense fallback={<Text>Loading draft</Text>}>
      <Label />
    </Suspense>,
    'Completed report',
  ],
  [
    'independent streaming Markdown',
    <KiMarkdown streaming srcText={'Name | State\n--- | ---'} />,
    undefined,
  ],
  [
    'localized Markdown task states',
    <KiMarkdown
      srcText={'- [x] Ship\n- [ ] Review'}
      taskCheckedLabel="Terminée"
      taskUncheckedLabel="À faire"
    />,
    undefined,
  ],
] as const) {
  example(`Conversation and Message ${kind}`, async () => {
    const spoken = announce();
    const view = (streaming: boolean) => (
      <KiConversation label="Transcript">
        <KiMessage messageRole="user">Show **literal** punctuation</KiMessage>
        <KiMessage messageRole="event">Event **literal** punctuation</KiMessage>
        <KiMessage streaming={streaming} {...(announcement === undefined ? {} : { announcement })}>
          {child}
        </KiMessage>
      </KiConversation>
    );
    const mounted = await mount(view(true));
    await mounted.rerender(frame(view(false)));
    return {
      displayedClosed: display(),
      readingTargets: reading(),
      press: spoken.mock.calls.map(([text]) => text),
    };
  });
}

const usePresence = Object.hasOwn(paginationEntry, 'usePaginationSlotPresence')
  ? usePaginationSlotPresence
  : () => undefined;

example('Conversation completion while composed Suspense falls back', async () => {
  const spoken = announce();
  let resolve!: (value: string) => void;
  const source = new Promise<string>((done) => {
    resolve = done;
  });
  function Reply() {
    return <KiMarkdown srcText={use(source)} />;
  }
  function CustomReply() {
    return (
      <Suspense fallback={<Text>Loading draft</Text>}>
        <Reply />
      </Suspense>
    );
  }
  const view = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming} announcement="Build ready">
        <CustomReply />
      </KiMessage>
    </KiConversation>
  );
  const mounted = await mount(view(true));
  const displayedOpen = display();
  await mounted.rerender(frame(view(false)));
  await act(async () => {
    resolve('**Build ready**');
    await source;
  });
  return {
    displayedOpen,
    displayedClosed: display(),
    press: spoken.mock.calls.map(([text]) => text),
  };
});

function PagerAction({ present, press }: { present: boolean; press: () => void }) {
  usePresence(present);
  return present ? (
    <Pressable
      role="button"
      accessibilityLabel="More results"
      onPress={press}
      style={{ position: 'absolute', width: 44, height: 44 }}
    />
  ) : null;
}
for (const kind of [
  'conditional null',
  'empty fragment',
  'icon only',
  'occupied sibling',
] as const) {
  example(`Pagination ${kind}`, async () => {
    const change = jest.fn<NonNullable<Parameters<typeof KiPagination>[0]['onKiPageChange']>>();
    const press = jest.fn();
    const view = (present: boolean) => (
      <KiPagination page={2} pages={5} onKiPageChange={change}>
        {kind === 'conditional null' ? (
          present ? (
            <PagerAction present press={press} />
          ) : null
        ) : kind === 'empty fragment' ? (
          <>{present && <PagerAction present press={press} />}</>
        ) : (
          <>
            <PagerAction present={present} press={press} />
            {kind === 'occupied sibling' && (
              <Pressable role="link" accessibilityLabel="Next results" />
            )}
          </>
        )}
      </KiPagination>
    );
    const mounted = await mount(view(true));
    const displayedOpen = reading();
    const authored = screen.queryByRole('button', { name: 'More results' });
    if (authored) await fireEvent.press(authored);
    await mounted.rerender(frame(view(false)));
    const displayedClosed = reading();
    const next = screen.queryByRole('button', { name: 'Next page' });
    if (next) await fireEvent.press(next);
    await mounted.rerender(frame(view(true)));
    return {
      displayedOpen,
      displayedClosed,
      readingTargets: reading(),
      submittedValue: change.mock.calls,
      press: press.mock.calls.length,
    };
  });
}

example('Progress Android reading target', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await mount(<KiProgress label="Uploading report" value={40} />);
  const progress = screen.getByLabelText('Uploading report');
  return {
    accessibleName: computeAccessibleName(progress),
    readingTargets: {
      accessible: progress.props.accessible ?? null,
      focusable: progress.props.focusable ?? null,
      screenReaderFocusable: progress.props.screenReaderFocusable ?? null,
    },
  };
});

example('MobileNavItem ignored wrapper', async () => {
  const navigate = jest.fn();
  await mount(
    <KiMobileNav>
      <KiMobileNavItem href="/inbox" iconName="inbox">
        <View importantForAccessibility="no">
          <Text>Inbox</Text>
        </View>
      </KiMobileNavItem>
    </KiMobileNav>,
    navigate,
  );
  const tab = screen.getByRole('tab');
  const accessibleName = computeAccessibleName(tab);
  await fireEvent.press(tab);
  return { accessibleName, press: navigate.mock.calls };
});

example('MobileNavItem native name for a custom caption', async () => {
  function InboxCaption() {
    return <Text>Inbox</Text>;
  }
  const route = jest.fn();
  await mount(
    <KiMobileNav>
      <KiMobileNavItem href="/inbox" iconName="">
        <InboxCaption />
      </KiMobileNavItem>
    </KiMobileNav>,
    route,
  );
  const tab = screen.getByRole('tab');
  const accessibleName = computeAccessibleName(tab);
  await fireEvent.press(tab);
  return { accessibleName, displayedClosed: display(), press: route.mock.calls };
});

example('PromptInput draft and submit', async () => {
  const submit = jest.fn();
  await mount(<KiPromptInput label="Draft" onKiSubmit={submit} />);
  const field = screen.getByLabelText('Draft');
  await fireEvent.changeText(field, 'Review the release');
  const displayedOpen = field.props.value;
  const button = screen.getByRole('button', { name: 'Send' });
  await fireEvent.press(button);
  return { displayedOpen, displayedClosed: field.props.value, submittedValue: submit.mock.calls };
});

example('GenUI literal Message and explicit Markdown origin policy', async () => {
  const write = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const onNavigate = jest.fn();
  const options = { allowedUrlOrigins: ['https://docs.example.test'] };
  const raw = '[Guide](https://docs.example.test/guide)';
  const view = (formatted: boolean) => (
    <KiGenUiView
      options={options}
      spec={{
        version: 1,
        root: {
          component: 'ki-message',
          slots: {
            '': [
              formatted
                ? {
                    component: 'ki-markdown',
                    slots: { '': [raw + ' [Outside](https://other.example.test/guide)'] },
                  }
                : raw,
            ],
          },
        },
      }}
    />
  );
  const mounted = await mount(view(false), onNavigate);
  const displayedClosed = display();
  await mounted.rerender(themed(view(true), { groups, theme: reducedMotionTheme, onNavigate }));
  const readingTargets = reading();
  const link = screen.queryByRole('link', { name: 'Guide' });
  if (link) await fireEvent.press(link);
  return { displayedClosed, displayedOpen: display(), readingTargets, press: write.mock.calls };
});

example('Badge caption names an authored action in a ListItem', async () => {
  await mount(
    <KiListItem
      end={
        <Pressable role="button">
          <KiBadge>New</KiBadge>
        </Pressable>
      }
    >
      North
    </KiListItem>,
  );
  return { readingTargets: reading(), displayedClosed: display() };
});

example('Card opens the row or activates its footer', async () => {
  const route = jest.fn();
  const save = jest.fn();
  await mount(
    <KiCard
      href="/project"
      footer={
        <Pressable role="button" onPress={save}>
          <Text>Save</Text>
        </Pressable>
      }
    >
      Project
    </KiCard>,
    route,
  );
  const readingTargets = reading();
  const link = screen.queryByRole('link');
  if (link) await fireEvent.press(link);
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  return {
    readingTargets,
    displayedClosed: display(),
    press: { route: route.mock.calls, save: save.mock.calls.length },
  };
});

for (const [kind, title] of [
  [
    'sibling paragraphs',
    <>
      <Text>Release</Text>
      <Text>notes</Text>
    </>,
  ],
  [
    'inline spans',
    <Text>
      Release<Text>notes</Text>
    </Text>,
  ],
] as const) {
  example(`Card generated link name from ${kind}`, async () => {
    const route = jest.fn();
    await mount(<KiCard href="/release" header={title} />, route);
    const link = screen.getByRole('link');
    const accessibleName = computeAccessibleName(link);
    const displayedClosed = display();
    await fireEvent(link, 'accessibilityTap');
    return { accessibleName, displayedClosed, press: route.mock.calls };
  });
}

example('CodeBlock copies exact source', async () => {
  const writeClipboard = jest.fn<(text: string) => void>();
  await mount(<KiCodeBlock writeClipboard={writeClipboard}>{'  build()\n'}</KiCodeBlock>);
  const readingTargets = reading();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  return { readingTargets, displayedClosed: display(), press: writeClipboard.mock.calls };
});

example('FAB visible caption and press', async () => {
  const action = jest.fn();
  await mount(
    <KiFab extended onClick={action}>
      <Text>Com</Text>
      <Text>pose</Text>
    </KiFab>,
  );
  const target = screen.getByRole('button');
  const accessibleName = computeAccessibleName(target) ?? null;
  await fireEvent.press(target);
  return { accessibleName, displayedClosed: display(), press: action.mock.calls.length };
});

example('FAB menu item label and value', async () => {
  const select = jest.fn();
  await mount(
    <KiFabMenu label="Create" open onKiSelect={select}>
      <KiFabMenuItem value="issue">
        <Text>
          New issue<Text aria-hidden> (ID)</Text>
        </Text>
      </KiFabMenuItem>
      <KiFabMenuItem value="comment">New comment</KiFabMenuItem>
    </KiFabMenu>,
  );
  const [target] = screen.getAllByRole('menuitem');
  if (!target) throw new Error('Missing FAB menu item');
  const accessibleName = computeAccessibleName(target) ?? null;
  const displayedOpen = display();
  await fireEvent.press(target);
  return { accessibleName, displayedOpen, submittedValue: select.mock.calls };
});

example('Menu item caption and value', async () => {
  const select = jest.fn();
  await mount(
    <KiMenu anchor={<Pressable role="button" accessibilityLabel="Actions" />} onKiSelect={select}>
      <KiMenuItem>
        <Text>
          Open file<Text aria-hidden> (ID)</Text>
        </Text>
      </KiMenuItem>
    </KiMenu>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Actions' }));
  const item = screen.getByRole('menuitem');
  const accessibleName = computeAccessibleName(item) ?? null;
  const displayedOpen = display();
  await fireEvent.press(item);
  return { accessibleName, displayedOpen, submittedValue: select.mock.calls };
});

example('FilterBar applied chip removal', async () => {
  const change = jest.fn();
  await mount(
    <KiFilterBar
      filters={[
        { key: 'city', label: 'City', multiple: true, options: [{ value: 'rome', label: 'Rome' }] },
      ]}
      value={{ city: ['rome'] }}
      onKiFilterChange={change}
    />,
  );
  const target = screen.getByRole('button', { name: 'Remove City: Rome' });
  const accessibleName = computeAccessibleName(target);
  const displayedClosed = display();
  await fireEvent.press(target);
  return { accessibleName, displayedClosed, submittedValue: change.mock.calls };
});

example('SearchSuggestion highlights and removes a recent option', async () => {
  const remove = jest.fn();
  await mount(
    <KiSearch mode="docked" open value="par" onKiRemoveRecent={remove}>
      <KiSearchSuggestion value="paris" recent>
        <Text>Paris</Text>
      </KiSearchSuggestion>
    </KiSearch>,
  );
  const searchText = screen.getByRole('searchbox').props.value;
  const readingTargets = reading();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Paris' }));
  return { searchText, readingTargets, submittedValue: remove.mock.calls };
});

for (const [kind, caption] of [
  [
    'wrapped',
    <View>
      <Text>Paris</Text>
    </View>,
  ],
  ['custom authored', <Caption>Paris</Caption>],
] as const) {
  example(`SearchSuggestion ${kind} caption with an independent value`, async () => {
    const search = jest.fn();
    const remove = jest.fn();
    await mount(
      <KiSearch mode="docked" open onKiSearch={search} onKiRemoveRecent={remove}>
        <KiSearchSuggestion value="city-001" recent>
          {caption}
        </KiSearchSuggestion>
      </KiSearch>,
    );
    const row = screen.getByRole('option');
    const readingTargets = reading();
    const accessibleName = computeAccessibleName(row);
    await fireEvent.press(row);
    await fireEvent.press(screen.getByRole('button', { name: /^Remove /u }));
    return {
      accessibleName,
      readingTargets,
      submittedValue: search.mock.calls,
      press: remove.mock.calls,
    };
  });
}

example('ConversationList opens a named history item', async () => {
  const open = jest.fn();
  await mount(
    <KiConversationList
      items={[{ id: 'release', title: 'Release notes', updated: Date.now() }]}
      onKiOpenConversation={open}
    />,
  );
  const target = screen.getByLabelText('Release notes');
  const readingTargets = reading();
  await fireEvent.press(target);
  return { readingTargets, submittedValue: open.mock.calls };
});

example('Toolbar preserves a named inline action', async () => {
  const press = jest.fn();
  await mount(
    <KiToolbar label="Formatting" variant="inline">
      <Pressable role="button" onPress={press}>
        <Text>Bold</Text>
      </Pressable>
    </KiToolbar>,
  );
  const readingTargets = reading();
  await fireEvent.press(screen.getByRole('button', { name: 'Bold' }));
  return { readingTargets, displayedClosed: display(), press: press.mock.calls.length };
});

example('UserMenu preserves a named custom action', async () => {
  const select = jest.fn();
  await mount(
    <KiUserMenu name="Taylor" onKiSelect={select}>
      <KiMenuItem value="settings">Settings</KiMenuItem>
    </KiUserMenu>,
  );
  const displayedClosed = display();
  await fireEvent.press(screen.getByLabelText(/^Account: Taylor/u));
  const displayedOpen = display();
  const readingTargets = reading();
  await fireEvent.press(screen.getByRole('menuitem', { name: 'Settings' }));
  return { displayedClosed, displayedOpen, readingTargets, submittedValue: select.mock.calls };
});

example('Transcript filters captions and copies the original source', async () => {
  const write = jest.fn<(text: string) => void>();
  await mount(
    <KiTranscript
      searchable
      writeClipboard={write}
      segments={[
        { start: 0, end: 4, speaker: 'Taylor', text: 'Start here.' },
        { start: 4, end: 8, speaker: 'Anders', text: 'Continue.' },
      ]}
    />,
  );
  const displayedClosed = display();
  await fireEvent.changeText(screen.getByLabelText('Search the transcript'), 'Continue');
  const displayedOpen = display();
  const readingTargets = reading();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy transcript' }));
  return { displayedClosed, displayedOpen, readingTargets, press: write.mock.calls };
});

example('Form submits an authored field', async () => {
  const submit = jest.fn();
  function ProjectField() {
    const field = useKiFormField({ name: 'project', value: 'Release' });
    return (
      <Pressable role="button" onPress={field.submit}>
        <Text>Submit project</Text>
      </Pressable>
    );
  }
  await mount(
    <KiForm onKiSubmit={submit}>
      <ProjectField />
    </KiForm>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Submit project' }));
  return { readingTargets: reading(), submittedValue: submit.mock.calls };
});

example('Wizard and WizardStep display the next step', async () => {
  const change = jest.fn();
  await mount(
    <KiWizard onKiStepChange={change}>
      <KiWizardStep stepId="project" label="Project">
        <Text>Release</Text>
      </KiWizardStep>
      <KiWizardStep stepId="review" label="Review">
        <Text>Confirm</Text>
      </KiWizardStep>
    </KiWizard>,
  );
  const displayedClosed = display();
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  return { displayedClosed, displayedOpen: display(), submittedValue: change.mock.calls };
});

it.each(cases)('$example', async ({ example: name, observe }) => {
  const observation = await observe();
  expect(Object.keys(observation).length).toBeGreaterThan(0);
  results[name] = {
    submittedValue: null,
    accessibleName: null,
    searchText: null,
    displayedClosed: null,
    displayedOpen: null,
    readingTargets: null,
    press: null,
    ...observation,
  };
});

afterAll(() => {
  if (process.env.KIMEN_NATIVE_PARITY_CAPTURE)
    writeFileSync(
      join(process.env.KIMEN_NATIVE_PARITY_CAPTURE, 'views.json'),
      JSON.stringify(results),
    );
});
