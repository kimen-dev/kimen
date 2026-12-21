// @spec:295-react-native-expo-gallery
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Polyline } from 'react-native-svg';
import type { FixtureNode } from '../src/model';
import {
  inspectAuthored,
  inspectEdits,
  inspectFocus,
  inspectRenderedTree,
  inspectTouchTargets,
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
      'focus: Edit example has no contrasting token-backed focus indicator',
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

it('S1 audits persistent edits but leaves an expanded select typeahead to its choice contract', async () => {
  await render(
    <View testID="example">
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel="Time zone"
        accessibilityState={{ expanded: true }}
      >
        <Text>Europe/Madrid</Text>
      </Pressable>
      <TextInput accessibilityLabel="Time zone" value="" onChangeText={() => undefined} />
      <TextInput accessibilityLabel="Notes" value="" onChangeText={() => undefined} />
    </View>,
  );
  const violations: string[] = [];
  await inspectEdits(
    screen.getByTestId('example'),
    { ...fixture, tag: 'ki-time-slot-picker' },
    [],
    violations,
  );
  expect(violations).toEqual(['edit: Notes lost “Gallery edit” on blur']);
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

it('S1 treats the overlay arrow as panel paint and still audits decorative glyphs', async () => {
  await render(
    <View testID="example" style={{ backgroundColor: '#ffffff' }}>
      <View pointerEvents="none" style={{ position: 'absolute' }}>
        <Svg testID="kimen-overlay-arrow" width={22} height={12} viewBox="-1 -1 22 12">
          <Polygon points="0,10 10,0 20,10" fill="#ffffff" />
          <Polyline points="0,10 10,0 20,10" fill="none" stroke="#eeeeee" />
        </Svg>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute' }}>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path d="M4 20L20 4" fill="none" stroke="#ffffff" />
        </Svg>
      </View>
    </View>,
  );
  const violations: string[] = [];
  inspectRenderedTree(screen.getByTestId('example'), fixture, '#ffffff', violations);
  expect(violations).toEqual(['glyph: M4 20L20 4 1.00:1 below 3:1']);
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

it('S1 requires authored words to have visible paint and room to render', async () => {
  await render(
    <View testID="example" accessibilityLabel="Hidden panel">
      <View style={{ display: 'none' }}>
        <Text>Hidden panel</Text>
      </View>
      <Text style={{ color: 'transparent' }}>Unpainted label</Text>
      <Text style={{ fontSize: 0 }}>Zero-sized label</Text>
      <View style={{ height: 10, overflow: 'hidden' }}>
        <Text style={{ position: 'absolute', top: 20 }}>Clipped label</Text>
      </View>
      <View style={{ height: 10, overflow: 'hidden' }}>
        <Text style={{ lineHeight: 20 }}>Partially clipped line</Text>
      </View>
      <Text>Visible label</Text>
    </View>,
  );
  const example = screen.getByTestId('example');
  const authored = {
    ...fixture,
    children: [
      'Hidden panel',
      'Unpainted label',
      'Zero-sized label',
      'Clipped label',
      'Partially clipped line',
      'Visible label',
    ],
  };
  const violations: string[] = [];
  inspectAuthored(authored, [renderedText(example)], violations);
  expect(violations).toEqual([
    'authored: missing “Hidden panel”',
    'authored: missing “Unpainted label”',
    'authored: missing “Zero-sized label”',
    'authored: missing “Clipped label”',
    'authored: missing “Partially clipped line”',
  ]);
});

it.each(['ltr', 'rtl'] as const)('S1 measures the clipped hit region in %s', async (direction) => {
  await render(
    <View style={{ direction, overflow: 'hidden', width: 44, height: 44 }}>
      <View style={{ width: 80, height: 44 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clipped action"
          onPress={() => undefined}
          style={{ position: 'absolute', start: 24, width: 44, height: 44 }}
        />
      </View>
    </View>,
  );

  const violations: string[] = [];
  inspectTouchTargets([screen.getByRole('button')], violations);
  expect(violations).toEqual([
    'target: Clipped action resolves to 20 × 44 dp; expected at least 44 × 44 dp',
  ]);
});

function FocusProbe({ ink, sticky }: { readonly ink: string; readonly sticky: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ backgroundColor: '#ffffff' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Focus probe"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(sticky)}
        style={{
          borderColor: ink,
          borderWidth: 2,
          outlineColor: ink,
          outlineWidth: focused ? 2 : 0,
        }}
      />
    </View>
  );
}

it.each([
  ['#ffffff', false, ['focus: Focus probe has no contrasting token-backed focus indicator']],
  ['#000000', true, ['focus: Focus probe keeps focus paint after blur']],
  ['#000000', false, []],
] as const)(
  'S1 checks focus contrast and restoration with %s and sticky=%s',
  async (ink, sticky, expected) => {
    await render(<FocusProbe ink={ink} sticky={sticky} />);
    const violations: string[] = [];
    await inspectFocus([screen.getByRole('button')], new Set([ink]), violations);
    expect(violations).toEqual(expected);
  },
);

it.each([false, true])(
  'S1 applies the contrast exemption to a disabled field label: %s',
  async (disabled) => {
    await render(
      <View testID="select">
        <Text accessible={false} importantForAccessibility="no" style={{ color: '#dddddd' }}>
          Country
        </Text>
        <View
          accessible
          accessibilityRole="combobox"
          accessibilityLabel="Country"
          accessibilityState={{ disabled }}
        />
      </View>,
    );
    const violations: string[] = [];
    inspectRenderedTree(
      screen.getByTestId('select'),
      { tag: 'ki-select', props: { disabled }, children: [], slots: {} },
      '#ffffff',
      violations,
    );
    expect(violations).toEqual(disabled ? [] : [expect.stringContaining('text: Country')]);
  },
);

it.each([false, true])(
  'S1 applies the field label exemption to the nested combobox editor only when disabled: %s',
  async (disabled) => {
    await render(
      <View testID="combobox">
        <Text accessible={false} importantForAccessibility="no" style={{ color: '#dddddd' }}>
          Country
        </Text>
        <View>
          <TextInput
            accessibilityRole="combobox"
            accessibilityLabel="Country"
            accessibilityState={{ disabled }}
            editable={!disabled}
          />
        </View>
        <Text accessible={false} importantForAccessibility="no" style={{ color: '#dddddd' }}>
          Unrelated label
        </Text>
      </View>,
    );
    const violations: string[] = [];
    inspectRenderedTree(
      screen.getByTestId('combobox'),
      { ...fixture, tag: 'ki-combobox' },
      '#ffffff',
      violations,
    );
    expect(violations).toEqual(
      disabled
        ? [expect.stringContaining('text: Unrelated label')]
        : [
            expect.stringContaining('text: Country'),
            expect.stringContaining('text: Unrelated label'),
          ],
    );
  },
);

it.each([
  [
    'ki-checkpoint',
    'kimen-checkpoint-rule',
    <Line x1={0} x2={20} y1={1} y2={1} stroke="#eeeeee" />,
  ],
  [
    'ki-context-meter',
    'kimen-context-capacity-ring',
    <Circle cx={10} cy={10} r={8} fill="none" stroke="#eeeeee" />,
  ],
] as const)(
  'S1 audits %s text and other glyphs alongside supplementary graphics',
  async (tag, id, shape) => {
    await render(
      <View testID="example">
        <View
          testID={id}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Svg width={20} height={20}>
            {shape}
          </Svg>
        </View>
        <Text style={{ color: '#ffffff' }}>Meaningful text</Text>
        <Svg width={20} height={20}>
          <Path d="M4 20L20 4" fill="none" stroke="#ffffff" />
        </Svg>
      </View>,
    );
    const violations: string[] = [];
    inspectRenderedTree(screen.getByTestId('example'), { ...fixture, tag }, '#ffffff', violations);
    expect(violations).toEqual([
      'text: Meaningful text 1.00:1 below 4.5:1',
      'glyph: M4 20L20 4 1.00:1 below 3:1',
    ]);
  },
);

it.each(['#222222', '#ffffff', 'transparent'])(
  'S1 audits the prompt placeholder actually painted by its mirror (%s)',
  async (color) => {
    await render(
      <View testID="example">
        <Text
          testID="kimen-prompt-input-mirror"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{ color, position: 'absolute' }}
        >
          Ask a question
        </Text>
        <TextInput
          accessibilityLabel="Composer"
          placeholder="Ask a question"
          placeholderTextColor="transparent"
          value=""
          onChangeText={() => undefined}
        />
      </View>,
    );
    const violations: string[] = [];
    inspectRenderedTree(
      screen.getByTestId('example'),
      { ...fixture, tag: 'ki-prompt-input' },
      '#ffffff',
      violations,
    );
    if (color === '#222222') expect(violations).toEqual([]);
    else
      expect(violations).toContainEqual(
        expect.stringMatching(/^text: .* (?:has no visible paint|1\.00:1 below 4\.5:1)$/u),
      );
  },
);
