// @native:ki-list-item
// @native:ki-chip
// @native:ki-select
// @native:ki-option
// @native:ki-combobox
// @native:ki-copy-button
// @spec:279-react-native-display-content
// @spec:281-react-native-form-composites
// @spec:075-ki-chip
// @spec:005-ki-select
// @spec:086-ki-copy-button
// @spec:286-react-native-ai-leaves
// @spec:095-ki-combobox

import { KiChip } from '@kimen/react-native/ki-chip';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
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

const theme = { groups: [button, chip, combo, copy, icon, list, select, spinner] };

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
  expected: string;
}

const cases: NameCase[] = [
  {
    id: 'S13',
    component: 'ListItem',
    situation: 'wrapped caption with label and distinct value',
    children: <WrappedCaption />,
    label: 'Remove region',
    expected: 'Remove region',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'explicit accessibility label before label',
    children: <WrappedCaption />,
    label: 'Remove',
    accessibilityLabel: 'Archive region',
    expected: 'Archive region',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'direct inline caption excludes nested Preview',
    children: inline,
    expected: 'ACME',
  },
  {
    id: 'S10',
    component: 'ListItem',
    situation: 'hidden caption falls back to the row',
    children: privateText,
    expected: 'North',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'explicit accessibility label before label',
    children: inline,
    label: 'Acme',
    accessibilityLabel: 'Acme headquarters',
    expected: 'Acme headquarters',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'plain inline joins',
    children: inline,
    expected: 'ACME',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'hidden span is omitted',
    children: mixed,
    expected: 'Public',
  },
  {
    id: 'S8 S9',
    component: 'Chip',
    situation: 'textless caption falls back to value',
    children: <EmptyCaption />,
    expected: 'opaque-id',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'explicit accessibility label before label',
    children: inline,
    label: 'Acme',
    accessibilityLabel: 'Acme headquarters',
    expected: 'Acme headquarters',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'plain inline joins',
    children: inline,
    expected: 'ACME',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'hidden span is omitted',
    children: mixed,
    expected: 'Public',
  },
  {
    id: 'S8',
    component: 'Select',
    situation: 'empty caption falls back to value',
    expected: 'opaque-id',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'explicit accessibility label before label',
    children: inline,
    label: 'Acme',
    accessibilityLabel: 'Acme headquarters',
    expected: 'Acme headquarters',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'plain inline joins',
    children: inline,
    expected: 'ACME',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'hidden span is omitted',
    children: mixed,
    expected: 'Public',
  },
  {
    id: 'S8',
    component: 'Combobox',
    situation: 'empty caption falls back to value',
    expected: 'opaque-id',
  },
  {
    id: 'S13 S7',
    component: 'CopyButton',
    situation: 'textless caption keeps the localized default',
    children: <EmptyCaption />,
    expected: 'Copy',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'explicit label before caption',
    children: 'Visible caption',
    label: 'Copy report',
    expected: 'Copy report',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'explicit accessibility label before label',
    children: 'Visible caption',
    label: 'Copy report',
    accessibilityLabel: 'Copy report source',
    expected: 'Copy report source',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'plain inline joins',
    children: inline,
    expected: 'ACME',
  },
  {
    id: 'S13',
    component: 'CopyButton',
    situation: 'hidden span is omitted',
    children: mixed,
    expected: 'Public',
  },
];

it.each(cases)('$id $component names an action or option when $situation', async (entry) => {
  const { component, children, label, accessibilityLabel, expected } = entry;
  const labels = {
    ...(label === undefined ? {} : { label }),
    ...(accessibilityLabel === undefined ? {} : { accessibilityLabel }),
  };
  const value = 'opaque-id';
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
      expect(screen.getByRole('button', { name: expected })).toBeOnTheScreen();
      break;
    }
    case 'Chip': {
      await renderThemed(
        <KiChip type="assist" value={value} {...labels}>
          {children}
        </KiChip>,
        theme,
      );
      expect(screen.getByRole('button', { name: expected })).toBeOnTheScreen();
      break;
    }
    case 'Select':
    case 'Combobox': {
      const row = (
        <KiOption value={value} {...labels}>
          {children}
        </KiOption>
      );
      await renderThemed(
        component === 'Select' ? (
          <KiSelect label="Company">{row}</KiSelect>
        ) : (
          <KiCombobox label="Company">{row}</KiCombobox>
        ),
        theme,
      );
      const picker = screen.getByRole('combobox', { name: 'Company' });
      await fireEvent(picker, component === 'Select' ? 'press' : 'focus');
      expect(screen.getByRole('option', { name: expected })).toBeOnTheScreen();
      break;
    }
    case 'CopyButton': {
      const exact = '  opaque-id\n';
      const writeClipboard = jest.fn();
      await renderThemed(
        <KiCopyButton value={exact} writeClipboard={writeClipboard} {...labels}>
          {children}
        </KiCopyButton>,
        theme,
      );
      const action = screen.getByRole('button', { name: expected });
      await fireEvent.press(action);
      expect(writeClipboard.mock.calls).toEqual([[exact]]);
      break;
    }
  }
});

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
  },
);
