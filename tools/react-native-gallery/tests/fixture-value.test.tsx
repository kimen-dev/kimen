// @spec:295-react-native-expo-gallery
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { KiRating } from '@kimen/react-native/ki-rating';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import { themes } from '../generated/registry';
import samples from '../generated/pages.json';
import type { Page } from '../src/model';
import { inspectFixtureValue } from './fixture-value';

const pages = samples as readonly Page[];

it.each(['25%', '40%'] as const)(
  'S1 checks the passive linear progress fill at %s',
  async (width) => {
    const fixture = pages
      .find(({ tag }) => tag === 'ki-progress')
      ?.examples.find(
        ({ props }) => props['indeterminate'] === true && props['shape'] !== 'circular',
      );
    if (!fixture) throw new Error('Missing indeterminate progress fixture');
    await render(
      <View testID="example">
        <View accessibilityRole="progressbar" accessibilityLabel={String(fixture.props['label'])}>
          <View
            testID="kimen-progress-fill"
            style={{ width, height: 4, backgroundColor: '#225511' }}
          />
        </View>
      </View>,
    );
    const violations: string[] = [];
    inspectFixtureValue(screen.getByTestId('example'), fixture, violations);
    expect(violations).toEqual(
      width === '40%' ? [] : [expect.stringContaining('visible fill should be 40% wide')],
    );
  },
);

it('S1 requires the readonly rating image to name both the authored label and score', async () => {
  const fixture = pages
    .find(({ tag }) => tag === 'ki-rating')
    ?.examples.find(({ props }) => props['readonly'] === true);
  const theme = themes[0];
  if (!fixture || !theme) throw new Error('Missing readonly rating fixture or theme');
  const label = String(fixture.props['label']);
  const view = (name: string) => (
    <KimenThemeProvider theme={theme.select} groups={theme.groups}>
      <View testID="example">
        <KiRating readonly label={name} value={4.3} />
      </View>
    </KimenThemeProvider>
  );
  const mounted = await render(view(label));
  const violations: string[] = [];
  inspectFixtureValue(screen.getByTestId('example'), fixture, violations);
  expect(violations).toEqual([]);
  await mounted.rerender(view(''));
  inspectFixtureValue(screen.getByTestId('example'), fixture, violations);
  expect(violations).toEqual([
    expect.stringContaining(`accessible rating should be ${label}, Rated 4.3 out of 5`),
  ]);
});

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

it.each([false, true])(
  'S1 checks the funnel against its authored rows with empty-data mutation=%s',
  async (empty) => {
    const fixture = pages
      .find(({ tag }) => tag === 'ki-chart')
      ?.examples.find(({ props }) => props['heading'] === 'Workspace activation');
    const theme = themes[0];
    if (!fixture || !theme) throw new Error('Missing authored funnel fixture');
    const authored = fixture.props as unknown as KiChartProps;
    await render(
      <KimenThemeProvider theme={theme.select} groups={theme.groups}>
        <View testID="example">
          <KiChart {...authored} {...(empty ? { data: { rows: [] } } : {})} />
        </View>
      </KimenThemeProvider>,
    );
    const viewData = screen.queryByRole('button', { name: 'View data' });
    if (viewData) await fireEvent.press(viewData);
    const violations: string[] = [];
    inspectFixtureValue(screen.getByTestId('example'), fixture, violations);
    expect(violations).toEqual(
      empty
        ? [
            expect.stringContaining('Visits value 100'),
            expect.stringContaining('Activated value 40'),
            expect.stringContaining('Retained value 25'),
            expect.stringContaining('painted funnel widths'),
          ]
        : [],
    );
  },
);
