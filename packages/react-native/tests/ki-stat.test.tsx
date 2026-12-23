// @spec:088-ki-stat
// @native:ki-stat
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager, Text } from 'react-native';

import { KiStat } from '@kimen/react-native/ki-stat';
import { tokens } from '@kimen/react-native/theme/onmars/ki-stat';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialStat } from '@kimen/react-native/theme/material3/ki-stat';
import { first, hosts, renderThemed, styles, themed, paintContrast } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

const theme = { groups: [tokens] };
const visual = { includeHiddenElements: true };
const deltaInk = () => styles(screen.getByText('3 ms', visual)).color;

it('S1 S2 S3 S4 honors locale, direction, missing comparison and zero', async () => {
  const view = await renderThemed(
    <KiStat label="Latency" value={12} delta={-3} unit="ms" direction="lower-is-better" />,
    theme,
  );
  const favorable = deltaInk();
  await view.rerender(themed(<KiStat label="Latency" value={12} delta={-3} unit="ms" />, theme));
  expect(deltaInk()).not.toBe(favorable);
  await view.rerender(
    themed(
      <KiStat
        label="Latency"
        value={12.5}
        delta={0}
        lang="de"
        deltaFormat={{ minimumFractionDigits: 2 }}
      />,
      theme,
    ),
  );
  expect(screen.getByText('12,5', visual)).toBeOnTheScreen();
  expect(screen.getByText('0,00', visual)).toBeOnTheScreen();
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  await view.rerender(themed(<KiStat label="Latency" value={12} />, theme));
  expect(screen.getByLabelText('Latency, 12')).toBeOnTheScreen();
  expect(screen.queryByText('0,00', visual)).toBeNull();
});

it('S5 S6 S7 reads one passive summary and an independent chart', async () => {
  await renderThemed(
    <KiStat
      label="Latency"
      value={12}
      delta={-3}
      unit="ms"
      deltaLabel="vs last week"
      chart={
        <Text accessibilityRole="image" accessibilityLabel="Weekly latency">
          Chart
        </Text>
      }
    />,
    theme,
  );
  expect(screen.getAllByLabelText('Latency, 12 ms, down 3 ms vs last week')).toHaveLength(1);
  expect(screen.getByLabelText('Latency, 12 ms, down 3 ms vs last week').props.focusable).toBe(
    false,
  );
  expect(screen.getByRole('image', { name: 'Weekly latency' })).toBeOnTheScreen();
});

it('S8 S9 S10 S11 S12 uses native color, spacing and direction', async () => {
  const view = await renderThemed(<KiStat label="Latency" value={12} delta={2} />, theme);
  const surface = () => styles(first(hosts('View'))).backgroundColor;
  const before = surface();
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await view.rerender(
    themed(<KiStat label="Latency" value={12} delta={2} />, {
      theme: material,
      scheme: 'dark',
      density: 'touch',
      groups: [materialStat],
    }),
  );
  expect(surface()).not.toBe(before);
  expect(styles(first(hosts('View'))).direction).toBe('rtl');
  expect(screen.getByText('12', visual).props.numberOfLines).toBeUndefined();
  expect(hosts('RNSVGSvgView')).toHaveLength(1);
});

it.each(themeProfiles)(
  'S9 gives the metric frame an appropriate edge in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const select = themeSelector(name);
    await renderThemed(<KiStat label="Latency" value={12} testID="metric" />, {
      theme: (input) => select({ ...input, increasedContrast }),
      groups: themeGroups(name, 'ki-stat'),
      scheme,
    });
    const frame = styles(screen.getByTestId('metric'));
    expect(frame.borderWidth).toBe(1);
    const ratio = paintContrast(frame.borderColor, frame.backgroundColor);
    if (increasedContrast) expect(ratio).toBeGreaterThanOrEqual(3);
    else expect(ratio).toBeLessThan(3);
  },
);

it.each([
  ['12,5', '12,5 ms'],
  ['n/a', 'n/a ms'],
  ['+4', '+4 ms'],
])('[088 S13] [088 S14] shows the written value %s as written', async (value, shown) => {
  await renderThemed(<KiStat label="Latency" value={value} unit="ms" />, theme);
  expect(screen.getByText(shown, visual)).toBeOnTheScreen();
  expect(screen.getByLabelText(`Latency, ${shown}`)).toBeOnTheScreen();
});

it('[088 S15] sets the change and its reference period on one baseline', async () => {
  await renderThemed(
    <KiStat label="Latency" value={12} delta={-3} unit="ms" deltaLabel="vs last week" />,
    theme,
  );
  const rows = hosts('View').filter((host) => styles(host).alignItems === 'baseline');
  expect(rows).toHaveLength(1);
});
