// @spec:295-react-native-expo-gallery
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { FixtureNode } from '../src/model';
import {
  inspectAuthored,
  inspectEdits,
  inspectFocus,
  inspectRenderedTree,
  renderedText,
} from './rendered-invariants';

const fixture: FixtureNode = {
  tag: 'ki-input',
  children: ['An authored sentence'],
  props: {},
  slots: {},
};

it('S1 detects a missing name, invisible paint, dropped edits, missing text and missing focus', async () => {
  await render(
    <View testID="example" style={{ backgroundColor: '#ffffff' }}>
      <Pressable accessibilityRole="button" onPress={() => undefined}>
        <Svg width={24} height={24}>
          <Path d="M0 0h24v24H0z" fill="#ffffff" />
        </Svg>
      </Pressable>
      <Text style={{ color: '#ffffff' }}>Actual text</Text>
      <TextInput accessibilityLabel="Edit example" value="" onChangeText={() => undefined} />
    </View>,
  );
  const example = screen.getByTestId('example');
  const violations: string[] = [];
  const controls = inspectRenderedTree(example, fixture, '#ffffff', violations);
  await inspectFocus(controls, new Set(['#181613']), violations);
  await inspectEdits(example, fixture, [], violations);
  inspectAuthored(fixture, [renderedText(example)], violations);
  expect(violations).toEqual(
    expect.arrayContaining([
      'name: button is unnamed',
      expect.stringMatching(/^glyph: .*1\.00:1 below 3:1$/u),
      'text: Actual text 1.00:1 below 4.5:1',
      'focus: Edit example has no token-backed focus indicator',
      'edit: Edit example lost “Gallery edit” on blur',
      'authored: missing “An authored sentence”',
    ]),
  );
});

it('S1 rejects a dropped edit when the unselected choice is still visible', async () => {
  await render(
    <View testID="example">
      <TextInput
        accessibilityLabel="Assignee"
        accessibilityRole="combobox"
        value="Ana"
        onChangeText={() => undefined}
      />
      <Pressable accessibilityRole="option" onPress={() => undefined}>
        <Text>Juan</Text>
      </Pressable>
    </View>,
  );
  const choices: FixtureNode = {
    tag: 'ki-combobox',
    props: {},
    slots: {},
    children: [{ tag: 'ki-option', props: { value: 'juan' }, slots: {}, children: ['Juan'] }],
  };
  const violations: string[] = [];
  await inspectEdits(screen.getByTestId('example'), choices, [], violations);
  expect(violations).toContain('edit: Assignee lost “Juan” on blur');
});

it('S1 rejects mounted glyph geometry without visible paint', async () => {
  await render(
    <View testID="example">
      <Pressable accessibilityRole="button" accessibilityLabel="Rename">
        <Svg width={24} height={24}>
          <Path d="M4 20L20 4" fill="none" />
        </Svg>
      </Pressable>
    </View>,
  );
  const violations: string[] = [];
  inspectRenderedTree(screen.getByTestId('example'), fixture, '#ffffff', violations);
  expect(violations).toContain('glyph: M4 20L20 4 has no visible paint');
});

it('S1 exempts a disabled control’s paint and still audits its name and enabled siblings', async () => {
  await render(
    <View testID="example">
      <Pressable accessibilityRole="button" disabled accessibilityLabel="Paused">
        <Svg width={24} height={24}>
          <Path d="M4 20L20 4" fill="none" stroke="#eeeeee" />
        </Svg>
        <Text style={{ color: '#eeeeee' }}>Paused</Text>
      </Pressable>
      <Pressable accessibilityRole="button" disabled />
      <Text style={{ color: '#eeeeee' }}>Enabled sibling</Text>
      <TextInput
        accessibilityLabel="Read only"
        editable={false}
        value="Read only"
        style={{ color: '#eeeeee' }}
      />
    </View>,
  );
  const violations: string[] = [];
  const controls = inspectRenderedTree(
    screen.getByTestId('example'),
    fixture,
    '#ffffff',
    violations,
  );
  expect(controls).toContain(screen.getByRole('button', { name: 'Paused' }));
  expect(violations).toEqual([
    'name: button is unnamed',
    expect.stringMatching(/^text: Enabled sibling .* below 4.5:1$/u),
    expect.stringMatching(/^text: Read only .* below 4.5:1$/u),
  ]);
});
