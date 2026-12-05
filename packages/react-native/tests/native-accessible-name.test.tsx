// @native:ki-list-item
// @native:ki-chip
// @native:ki-select
// @native:ki-option
// @native:ki-combobox
// @native:ki-copy-button
// @native:ki-card
// @native:ki-fab
// @native:ki-fab-menu-item
// @native:ki-menu-item
// @native:ki-mobile-nav-item
// @native:ki-search-suggestion
// @spec:009-ki-card
// @spec:104-ki-fab
// @spec:128-ki-fab-menu
// @spec:081-ki-menu
// @spec:119-ki-mobile-nav
// @spec:099-ki-search
// @spec:279-react-native-display-content
// @spec:281-react-native-form-composites
// @spec:075-ki-chip
// @spec:005-ki-select
// @spec:086-ki-copy-button
// @spec:286-react-native-ai-leaves
// @spec:095-ki-combobox

import { KiCard } from '@kimen/react-native/ki-card';
import { KiFab } from '@kimen/react-native/ki-fab';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { KiChip } from '@kimen/react-native/ki-chip';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as fab } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fab_menu_item } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as mobile_nav } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as mobile_nav_item } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';
import { tokens as search } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as combo } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { renderThemed } from './support.js';

const theme = {
  groups: [
    button,
    chip,
    combo,
    copy,
    icon,
    list,
    select,
    spinner,
    card,
    fab,
    fab_menu_item,
    menu,
    mobile_nav,
    mobile_nav_item,
    search,
  ],
};

function EmptyCaption() {
  return null;
}

function WrappedCaption() {
  return (
    <View>
      <Text>Visible caption</Text>
    </View>
  );
}

const inline = (
  <>
    <Text>AC</Text>
    <Text>ME</Text>
  </>
);
const mixed = (
  <>
    <Text>Public</Text>
    <Text importantForAccessibility="no-hide-descendants">Private</Text>
  </>
);
const privateText = (
  <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    Private
  </Text>
);

interface NameCase {
  id: string;
  component: 'ListItem' | 'Chip' | 'Select' | 'Combobox' | 'CopyButton';
  situation: string;
  children?: ReactNode;
  label?: string;
  accessibilityLabel?: string;
  name: string;
  value: string;
}

const cases: NameCase[] = [
  {
    id: 'S13',
    component: 'ListItem',
    situation: 'wrapped caption with label and distinct value',
    children: <WrappedCaption />,
    label: 'Remove region',
    value: 'opaque-id',
    name: 'Remove region',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'explicit accessibility label before label',
    children: <WrappedCaption />,
    label: 'Remove',
    accessibilityLabel: 'Archive region',
    value: 'opaque-id',
    name: 'Archive region',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'direct inline caption excludes nested Preview',
    children: inline,
    value: 'opaque-id',
    name: 'ACME',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'textless custom caption falls back to the row',
    children: <EmptyCaption />,
    value: 'opaque-id',
    name: 'North',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'hidden caption falls back to the row',
    children: privateText,
    value: 'opaque-id',
    name: 'North',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'explicit accessibility label before label',
    children: inline,
    label: 'Acme',
    accessibilityLabel: 'Acme headquarters',
    value: 'opaque-id',
    name: 'Acme headquarters',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'plain inline joins',
    children: inline,
    value: 'opaque-id',
    name: 'ACME',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'hidden span is omitted',
    children: mixed,
    value: 'opaque-id',
    name: 'Public',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'textless caption falls back to value',
    children: <EmptyCaption />,
    value: 'opaque-id',
    name: 'opaque-id',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'explicit accessibility label before label',
    children: inline,
    label: 'Acme',
    accessibilityLabel: 'Acme headquarters',
    value: 'opaque-id',
    name: 'Acme headquarters',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'plain inline joins',
    children: inline,
    value: 'opaque-id',
    name: 'ACME',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'hidden span is omitted',
    children: mixed,
    value: 'opaque-id',
    name: 'Public',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'empty caption falls back to value',
    value: 'opaque-id',
    name: 'opaque-id',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'explicit accessibility label before label',
    children: inline,
    label: 'Acme',
    accessibilityLabel: 'Acme headquarters',
    value: 'opaque-id',
    name: 'Acme headquarters',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'plain inline joins',
    children: inline,
    value: 'opaque-id',
    name: 'ACME',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'hidden span is omitted',
    children: mixed,
    value: 'opaque-id',
    name: 'Public',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'empty caption falls back to value',
    value: 'opaque-id',
    name: 'opaque-id',
  },
  {
    id: 'S13 S7',
    component: 'CopyButton',
    situation: 'textless caption keeps the localized default',
    children: <EmptyCaption />,
    value: '  opaque-id\n',
    name: 'Copy',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'explicit label before caption',
    children: 'Visible caption',
    label: 'Copy report',
    value: '  opaque-id\n',
    name: 'Copy report',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'explicit accessibility label before label',
    children: 'Visible caption',
    label: 'Copy report',
    accessibilityLabel: 'Copy report source',
    value: '  opaque-id\n',
    name: 'Copy report source',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'plain inline joins',
    children: inline,
    value: '  opaque-id\n',
    name: 'ACME',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'hidden span is omitted',
    children: mixed,
    value: '  opaque-id\n',
    name: 'Public',
  },
];

it.each(cases)('$id $component names an action or option when $situation', async (entry) => {
  const { component, children, label, accessibilityLabel, name, value } = entry;
  const labels = {
    ...(label === undefined ? {} : { label }),
    ...(accessibilityLabel === undefined ? {} : { accessibilityLabel }),
  };
  switch (component) {
    case 'ListItem': {
      await renderThemed(
        <KiListItem
          end={
            <Pressable role="button" onPress={jest.fn()} {...{ ...labels, value }}>
              {children}
              <Text role="link" onPress={jest.fn()}>
                Preview
              </Text>
            </Pressable>
          }
        >
          North
        </KiListItem>,
        theme,
      );
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
      break;
    }
    case 'Chip': {
      await renderThemed(
        <KiChip type="assist" value={value} {...labels}>
          {children}
        </KiChip>,
        theme,
      );
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
      break;
    }
    case 'Select':
    case 'Combobox': {
      const change = jest.fn();
      const row = (
        <KiOption value={value} {...labels}>
          {children}
        </KiOption>
      );
      await renderThemed(
        component === 'Select' ? (
          <KiSelect label="Company" onChange={change}>
            {row}
          </KiSelect>
        ) : (
          <KiCombobox label="Company" onChange={change}>
            {row}
          </KiCombobox>
        ),
        theme,
      );
      const picker = screen.getByRole('combobox', { name: 'Company' });
      await fireEvent(picker, component === 'Select' ? 'press' : 'focus');
      await fireEvent.press(screen.getByRole('option', { name }));
      expect(change.mock.calls).toEqual([[{ value }]]);
      break;
    }
    case 'CopyButton': {
      const writeClipboard = jest.fn<(value: string) => void>();
      await renderThemed(
        <KiCopyButton value={value} writeClipboard={writeClipboard} {...labels}>
          {children}
        </KiCopyButton>,
        theme,
      );
      const action = screen.getByRole('button', { name });
      await fireEvent.press(action);
      expect(writeClipboard.mock.calls).toEqual([[value]]);
      break;
    }
  }
});

it.each([
  {
    component: 'Select',
    optionValue: undefined,
    label: 'Globex',
    name: 'Globex headquarters',
    value: 'Globex',
  },
  {
    component: 'Combobox',
    optionValue: undefined,
    label: 'Globex',
    name: 'Globex headquarters',
    value: 'Globex',
  },
  { component: 'Select', optionValue: '', label: 'Globex', name: 'Globex headquarters', value: '' },
  {
    component: 'Combobox',
    optionValue: '',
    label: 'Globex',
    name: 'Globex headquarters',
    value: '',
  },
] as const)(
  'S1 S2 S8 S11 S12 $component restores the value "$value" with spoken name "$name"',
  async ({ component, optionValue, label, name, value }) => {
    const onChange = jest.fn();
    const Picker = component === 'Select' ? KiSelect : KiCombobox;
    const picker = (saved = false) => {
      const options = (
        <>
          <KiOption label="Acme" />
          <KiOption
            label={label}
            accessibilityLabel={name}
            {...(optionValue === undefined ? {} : { value: optionValue })}
          />
        </>
      );
      if (component === 'Combobox' && saved && value === '') {
        return (
          <KiCombobox label="Company" onChange={onChange} value={['']}>
            {options}
          </KiCombobox>
        );
      }
      return (
        <Picker label="Company" onChange={onChange} {...(saved ? { value } : {})}>
          {options}
        </Picker>
      );
    };
    const view = await renderThemed(picker(), theme);
    const field = () => screen.getByRole('combobox', { name: 'Company' });
    const open = async () => {
      if (component === 'Select') await fireEvent.press(field());
      else await fireEvent.changeText(field(), label);
    };
    await open();
    await fireEvent.press(screen.getByRole('option', { name }));
    expect(onChange.mock.calls).toEqual([[{ value }]]);
    await view.unmount();
    await renderThemed(picker(true), theme);
    expect(field()).toHaveAccessibilityValue({ text: name });
    await open();
    expect(screen.getByRole('option', { name, selected: true })).toBeOnTheScreen();
  },
);

it.each([
  ['Select', KiSelect, undefined],
  ['Select', KiSelect, 'No preference'],
  ['Combobox', KiCombobox, undefined],
  ['Combobox', KiCombobox, 'No preference'],
] as const)(
  'S1 S2 S8 S11 S12 %s keeps an unlabeled option with the legacy empty value (%#)',
  async (component, Picker, description) => {
    const change = jest.fn();
    await renderThemed(
      <Picker label="Company" onChange={change}>
        <KiOption {...(description === undefined ? {} : { description })} />
        {component === 'Combobox' && <KiOption description="Duplicate empty choice" />}
      </Picker>,
      theme,
    );
    const input = () => screen.getByRole('combobox');
    const open = () => fireEvent(input(), component === 'Select' ? 'press' : 'focus');
    await open();
    const choice = screen.getByRole('option', { selected: false });
    if (description) expect(choice).toHaveProp('accessibilityHint', description);
    await fireEvent.press(choice);
    expect(change.mock.calls).toEqual([[{ value: '' }]]);
    await open();
    expect(screen.getByRole('option', { selected: true })).toBeOnTheScreen();
  },
);

it.each([
  { component: 'Select', Picker: KiSelect },
  { component: 'Combobox', Picker: KiCombobox },
])(
  'S8 S11 $component keeps a named option without an explicit value',
  async ({ component, Picker }) => {
    await renderThemed(
      <Picker label="Company">
        <KiOption accessibilityLabel="Speech only" />
        <KiOption label="Acme" />
      </Picker>,
      theme,
    );
    await fireEvent(screen.getByRole('combobox'), component === 'Select' ? 'press' : 'focus');
    expect(screen.getByRole('option', { name: 'Speech only' })).toBeOnTheScreen();
    expect(screen.getByRole('option', { name: 'Acme' })).toBeOnTheScreen();
  },
);

it.each([
  {
    situation: 'all visible caption text is hidden from assistive technology',
    accessibilityLabel: undefined,
    expected: undefined,
  },
  {
    situation: 'the host supplies an explicit spoken label for hidden caption text',
    accessibilityLabel: 'Approved label',
    expected: 'Approved label',
  },
])(
  'S8 Select uses the same spoken name on the row and trigger when $situation',
  async ({ accessibilityLabel, expected }) => {
    await renderThemed(
      <KiSelect label="Company">
        <KiOption
          value="opaque-id"
          {...(accessibilityLabel === undefined ? {} : { accessibilityLabel })}
        >
          {privateText}
        </KiOption>
      </KiSelect>,
      theme,
    );
    const field = () => screen.getByRole('combobox', { name: 'Company' });
    await fireEvent.press(field());
    const row = screen.getByRole('option');
    expect(within(row).getByText('Private', { includeHiddenElements: true })).toBeOnTheScreen();
    if (expected === undefined) {
      expect(row.props.accessibilityLabel).toBeUndefined();
      expect(within(row).queryByText('Private')).toBeNull();
    } else {
      expect(row).toHaveAccessibleName(expected);
    }
    await fireEvent.press(row);
    expect(within(field()).getByText('Private', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(field().props.accessibilityValue).toEqual({ text: expected });
    if (expected === undefined) expect(within(field()).queryByText('Private')).toBeNull();
  },
);

it.each([
  {
    id: 'S1',
    component: 'Card',
    situation: 'hidden heading span',
    role: 'link',
    fixture: <KiCard href="/project" header={mixed} />,
    expected: 'Public',
  },
  {
    id: 'S1',
    component: 'FAB',
    situation: 'hidden caption span',
    role: 'button',
    fixture: <KiFab>{mixed}</KiFab>,
    expected: 'Public',
  },
  {
    id: 'S1',
    component: 'FAB menu item',
    situation: 'hidden caption span',
    role: 'menuitem',
    fixture: <KiFabMenuItem>{mixed}</KiFabMenuItem>,
    expected: 'Public',
  },
  {
    id: 'S1',
    component: 'Menu item',
    situation: 'hidden caption span',
    role: 'menuitem',
    fixture: <KiMenuItem>{mixed}</KiMenuItem>,
    expected: 'Public',
  },
  {
    id: 'S5 S14',
    component: 'MobileNav item',
    situation: 'empty caption uses the explicit fallback',
    role: 'tab',
    fixture: (
      <KiMobileNav>
        <KiMobileNavItem iconName="" href="/inbox" fallbackLabel="Open Inbox" />
      </KiMobileNav>
    ),
    expected: 'Open Inbox',
  },
  {
    id: 'S1',
    component: 'Search suggestion',
    situation: 'hidden caption span',
    role: 'option',
    fixture: (
      <KiSearch>
        <KiSearchSuggestion value="opaque-id">{mixed}</KiSearchSuggestion>
      </KiSearch>
    ),
    expected: 'Public',
  },
] as const)(
  '$id $component names an action when $situation',
  async ({ fixture, role, expected }) => {
    await renderThemed(fixture, theme);
    if (role === 'option') await fireEvent(screen.getByRole('searchbox'), 'focus');
    expect(screen.getByRole(role, { name: expected })).toBeOnTheScreen();
  },
);
