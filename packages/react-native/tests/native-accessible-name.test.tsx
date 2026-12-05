// @native:ki-list-item
// @native:ki-chip
// @native:ki-select
// @native:ki-option
// @native:ki-combobox
// @spec:279-react-native-display-content
// @spec:281-react-native-form-composites
// @spec:075-ki-chip
// @spec:005-ki-select
// @spec:095-ki-combobox

import { KiChip } from '@kimen/react-native/ki-chip';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as combo } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { renderThemed } from './support.js';

const theme = { groups: [chip, combo, list, select] };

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
  component: 'ListItem' | 'Chip' | 'Select' | 'Combobox';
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
  }
});
