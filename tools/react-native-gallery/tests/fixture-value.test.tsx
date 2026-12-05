// @spec:295-react-native-expo-gallery
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import samples from '../generated/pages.json';
import type { Page } from '../src/model';
import { inspectFixtureValue } from './fixture-value';

const pages = samples as readonly Page[];

it.each([
  [0, '0%', ['accessible value', 'visible fill']],
  [40, '0%', ['visible fill']],
  [0, '40%', ['accessible value']],
])(
  'S1 rejects progress at %d with %s fill when the fixture requires 40 percent',
  async (now, width, failed) => {
    const fixture = pages
      .find(({ tag }) => tag === 'ki-progress')
      ?.examples.find(({ props }) => props['value'] === 40 && props['shape'] === 'linear');
    if (!fixture) throw new Error('Missing authored progress fixture');
    await render(
      <View testID="example">
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading"
          accessibilityValue={{ min: 0, now, max: 100 }}
        >
          <View
            testID="kimen-progress-fill"
            style={{ width: width as `${number}%`, height: 4, backgroundColor: '#225511' }}
          />
        </View>
      </View>,
    );
    const violations: string[] = [];
    inspectFixtureValue(screen.getByTestId('example'), fixture, violations);
    expect(violations).toEqual(failed.map((part) => expect.stringContaining(part)));
  },
);

it('S1 rejects an indicator with the right spoken position and the wrong active dot', async () => {
  const fixture = pages
    .find(({ tag }) => tag === 'ki-indicator')
    ?.examples.find(({ props }) => props['count'] === 5 && props['current'] === 3);
  if (!fixture) throw new Error('Missing authored indicator fixture');
  await render(
    <View testID="example">
      <View accessibilityRole="image" accessibilityLabel="Slides, 3 / 5">
        {Array.from({ length: 5 }, (_, index) => (
          <View key={index} style={{ width: 8, height: 8, borderWidth: index === 0 ? 2 : 0 }} />
        ))}
      </View>
    </View>,
  );
  const violations: string[] = [];
  inspectFixtureValue(screen.getByTestId('example'), fixture, violations);
  expect(violations).toEqual([expect.stringContaining('visible dot 3')]);
});
