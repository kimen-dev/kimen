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
