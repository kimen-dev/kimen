// @native:ki-select
// @native:ki-option
// @native:ki-option-group
// @spec:323-ki-option-group

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { KiDivider } from '@kimen/react-native/ki-divider';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiOptionGroup } from '@kimen/react-native/ki-option-group';
import { KiSelect } from '@kimen/react-native/ki-select';
import { tokens as option } from '@kimen/react-native/theme/onmars/ki-option';
import { tokens as optionGroup } from '@kimen/react-native/theme/onmars/ki-option-group';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { renderAuthoredForm } from './authored-form-support.js';
import { renderThemed, styles } from './support.js';

const groups = [select, option, optionGroup];

const chapters = (extra: { onChange?: (detail: { value: string }) => void } = {}) => (
  <KiSelect label="Chapter" name="chapter" {...extra}>
    <KiOptionGroup label="Part one">
      <KiOption value="intro">Introduction</KiOption>
      <KiOption value="scope">Scope</KiOption>
    </KiOptionGroup>
    <KiOptionGroup label="Part two">
      <KiOption value="method">Method</KiOption>
    </KiOptionGroup>
  </KiSelect>
);

// The strings of the rendered tree in reading order.
function reading(node: unknown, found: string[] = []): string[] {
  if (typeof node === 'string') found.push(node);
  else if (Array.isArray(node)) for (const child of node) reading(child, found);
  else if (node && typeof node === 'object' && 'children' in node) {
    reading(node.children, found);
  }
  return found;
}

// The props of every rendered host that passes the test, in tree order.
function hosts(
  node: unknown,
  test: (props: Record<string, unknown>) => boolean,
  found: Record<string, unknown>[] = [],
): Record<string, unknown>[] {
  if (Array.isArray(node)) for (const child of node) hosts(child, test, found);
  else if (node && typeof node === 'object' && 'props' in node) {
    const { props, children } = node as { props: Record<string, unknown>; children?: unknown };
    if (test(props)) found.push(props);
    hosts(children, test, found);
  }
  return found;
}

async function open() {
  await fireEvent.press(screen.getByRole('combobox'));
}

it('[323 S1] shows each group heading above its own rows', async () => {
  await renderThemed(chapters(), { groups });
  await open();
  const words = ['Part one', 'Introduction', 'Scope', 'Part two', 'Method'];
  expect(reading(screen.toJSON()).filter((text) => words.includes(text))).toEqual(words);
});

it('[323 S2] exposes each heading as a header and keeps the row names', async () => {
  await renderThemed(chapters(), { groups });
  await open();
  expect(screen.getAllByRole('header').map((heading) => heading.props.accessibilityLabel)).toEqual([
    'Part one',
    'Part two',
  ]);
  expect(screen.getAllByRole('option').map((row) => row.props.accessibilityLabel)).toEqual([
    'Introduction',
    'Scope',
    'Method',
  ]);
});

it('[323 S3] [323 S4] gives a heading no press, selection or focus', async () => {
  const change = jest.fn();
  await renderThemed(chapters({ onChange: change }), { groups });
  await open();
  const heading = screen.getByRole('header', { name: 'Part one' });
  expect(heading.props.focusable).toBe(false);
  expect(heading.props.onResponderGrant).toBeUndefined();
  expect(heading.props.accessibilityState).toBeUndefined();
  expect(screen.queryByRole('option', { name: 'Part one' })).toBeNull();
  expect(change).not.toHaveBeenCalled();
  expect(screen.queryByRole('option', { selected: true })).toBeNull();
});

it('[323 S5] finds an option in any group by its text', async () => {
  const change = jest.fn();
  await renderThemed(chapters({ onChange: change }), { groups });
  await open();
  await fireEvent.changeText(screen.getByDisplayValue(''), 'Me');
  expect(screen.getByDisplayValue('Me')).toBeOnTheScreen();
  const highlighted = (name: string) =>
    styles(screen.getByRole('option', { name })).borderStartColor;
  expect(highlighted('Method')).not.toEqual(highlighted('Scope'));
  expect(change).not.toHaveBeenCalled();
});

it('[323 S6] commits a row inside a group once and submits its value', async () => {
  const change = jest.fn();
  const form = await renderAuthoredForm(chapters({ onChange: change }), groups);
  await open();
  await fireEvent.press(screen.getByRole('option', { name: 'Method' }));
  expect(change.mock.calls).toEqual([[{ value: 'method' }]]);
  expect(screen.getByRole('combobox')).toHaveAccessibilityValue({ text: 'Method' });
  expect(await form.entries()).toEqual([['chapter', 'method']]);
});

const models = (
  <KiSelect label="Model">
    <KiOption value="a" end={<Text>connected</Text>}>
      Model A
    </KiOption>
    <KiDivider />
    <KiOption value="b">Model B</KiOption>
  </KiSelect>
);

it('[323 S7] shows end content after the label of a row', async () => {
  await renderThemed(models, { groups });
  await open();
  const row = screen.getByRole('option', { name: 'Model A' });
  const words = reading(row.children).filter((text) => text !== '');
  expect(words).toEqual(['Model A', 'connected']);
});

it('[323 S8] keeps the label as the row name and speaks the end content as its hint', async () => {
  await renderThemed(models, { groups });
  await open();
  const row = screen.getByRole('option', { name: 'Model A' });
  expect(row.props.accessibilityLabel).toBe('Model A');
  expect(row.props.accessibilityHint).toBe('connected');
  const end = within(row).getByText('connected', { includeHiddenElements: true });
  const hidden = (node: { props: Record<string, unknown>; parent: unknown } | null): boolean =>
    node !== null &&
    (node.props.accessibilityElementsHidden === true ||
      hidden(node.parent as { props: Record<string, unknown>; parent: unknown } | null));
  expect(hidden(end)).toBe(true);
  await fireEvent.press(row);
  expect(screen.getByRole('combobox')).toHaveAccessibilityValue({ text: 'Model A' });
});

it('[323 S9] draws a divider between rows without making it a row', async () => {
  await renderThemed(models, { groups });
  await open();
  expect(screen.getAllByRole('option')).toHaveLength(2);
  const rules = hosts(
    screen.toJSON(),
    (props) =>
      props.importantForAccessibility === 'no-hide-descendants' &&
      StyleSheet.flatten(props.style as StyleProp<ViewStyle>)?.height === 1,
  );
  expect(rules.length).toBeGreaterThan(0);
});

const footnoted = (
  <KiSelect label="Model" footer={<Text>Draft models are not billed</Text>}>
    <KiOption value="a">Model A</KiOption>
    <KiOption value="b">Model B</KiOption>
  </KiSelect>
);

it('[323 S10] shows the footer below the last row', async () => {
  await renderThemed(footnoted, { groups });
  await open();
  const words = ['Model A', 'Model B', 'Draft models are not billed'];
  expect(reading(screen.toJSON()).filter((text) => words.includes(text))).toEqual(words);
});

it('[323 S11] keeps the footer out of the rows and out of the traversal', async () => {
  await renderThemed(footnoted, { groups });
  await open();
  expect(screen.getAllByRole('option')).toHaveLength(2);
  expect(screen.queryByRole('option', { name: /billed/u })).toBeNull();
  const note = screen.getByText('Draft models are not billed');
  expect(note.props.onPress).toBeUndefined();
  expect(note.props.focusable).not.toBe(true);
});

it('[323 S12] takes the heading ink from the option group tokens', async () => {
  await renderThemed(chapters(), {
    groups,
    tokens: { 'ki-option-group-label-fg': '#7a1fa2' },
  });
  await open();
  const heading = within(screen.getByRole('header', { name: 'Part one' })).getByText('Part one');
  expect(styles(heading).color).toBe('#7a1fa2');
});
