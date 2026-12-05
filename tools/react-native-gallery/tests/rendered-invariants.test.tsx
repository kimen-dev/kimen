// @spec:295-react-native-expo-gallery
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Pressable, View } from 'react-native';
import { inspectTouchTargets } from './rendered-invariants';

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
