// @spec:295-react-native-expo-gallery
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { inspectFocus, inspectRenderedTree, inspectTouchTargets } from './rendered-invariants';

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
