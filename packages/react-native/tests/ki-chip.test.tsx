// @native:ki-chip
// @spec:075-ki-chip
// @spec:281-react-native-form-composites

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiChip } from '@kimen/react-native/ki-chip';
import { tokens } from '@kimen/react-native/theme/onmars/ki-chip';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { Text, View } from 'react-native';
import { formContrast } from '../src/form-contrast.js';
import {
  first,
  hosts,
  renderThemed,
  state,
  styles,
  svgHost,
  svgStrokeColor,
  themed,
} from './support.js';

const labelPaint = (label: string) => {
  const pill = screen.getByText(label).parent;
  if (!pill) throw new Error('Missing chip pill');
  return pill;
};

it('[075 S1] [075 S4] [075 S11] [075 S18] toggles once through accessibility activation and paints the check', async () => {
  const change = jest.fn();
  const view = await renderThemed(<KiChip onKiChange={change}>Urgent</KiChip>, {
    groups: [tokens],
  });
  const button = screen.getByRole('togglebutton', { name: 'Urgent' });
  const painted = () => styles(labelPaint('Urgent'));
  const base = painted();
  await fireEvent(button, 'accessibilityTap');
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ selected: true });
  const selected = screen.getByRole('togglebutton', { name: 'Urgent' });
  expect(state(selected).checked).toBe(true);
  expect(painted().backgroundColor).not.toBe(base.backgroundColor);
  expect(svgHost()).toBeTruthy();

  await view.rerender(
    themed(
      <KiChip selected={false} onKiChange={change}>
        Urgent
      </KiChip>,
      { groups: [tokens] },
    ),
  );
  expect(state(screen.getByRole('togglebutton', { name: 'Urgent' })).checked).toBe(false);
  expect(change).toHaveBeenCalledTimes(1);
});

it('[075 S3] [075 S9] [075 S10] reports a single contextual action and blocks a disabled action', async () => {
  const action = jest.fn();
  await renderThemed(
    <>
      <KiChip type="assist" value="open" onKiActivate={action}>
        Details
      </KiChip>
      <KiChip type="assist" disabled onKiActivate={action}>
        Unavailable
      </KiChip>
    </>,
    { groups: [tokens] },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Details' }));
  await fireEvent(screen.getByText('Unavailable'), 'accessibilityTap');
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith({ value: 'open' });
});

it('[075 S13] [075 S19] names a separate remove action and honours a synchronous veto', async () => {
  const remove = jest
    .fn<NonNullable<Parameters<typeof KiChip>[0]['onKiRemove']>>()
    .mockReturnValueOnce(false);
  await renderThemed(
    <KiChip type="input" value="EU" removable removeAriaLabel="Discard region" onKiRemove={remove}>
      Europe
    </KiChip>,
    { groups: [tokens] },
  );
  const action = screen.getByRole('button', { name: 'Discard region' });
  expect(styles(action)).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(action, 'accessibilityTap');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Europe')).toBeTruthy();
  await fireEvent.press(action);
  expect(remove).toHaveBeenLastCalledWith({ value: 'EU' });
  expect(screen.queryByText('Europe')).toBeNull();
});

it('[075 S13] [075 S19] leaves hidden text out of the chip remove name', async () => {
  await renderThemed(
    <KiChip type="input" removable>
      <Text importantForAccessibility="no">
        Europe<Text accessibilityElementsHidden>Decoration</Text>
      </Text>
    </KiChip>,
    { groups: [tokens] },
  );
  expect(screen.getByRole('button', { name: 'Remove Europe' })).toBeOnTheScreen();
});

it('[075 S13] [075 S19] uses a visible caption for removal when the spoken caption and value are empty', async () => {
  const remove = jest.fn<NonNullable<Parameters<typeof KiChip>[0]['onKiRemove']>>();
  await renderThemed(
    <KiChip type="input" removable value="" onKiRemove={remove}>
      <Text accessibilityElementsHidden>Europe</Text>
    </KiChip>,
    { groups: [tokens] },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Europe' }));
  expect(remove.mock.calls).toEqual([[{ value: '' }]]);
});

it.each([
  { first: 'AC', label: 'ACME' },
  { first: 'AC ', label: 'AC ME' },
])(
  '[075 S8] [075 S9] [075 S13] preserves authored inline chip names $label',
  async ({ first, label }) => {
    const spans = (
      <>
        <Text>{first}</Text>
        <Text>ME</Text>
      </>
    );
    await renderThemed(
      <>
        <KiChip type="assist">{spans}</KiChip>
        <KiChip type="input" removable>
          {spans}
        </KiChip>
      </>,
      { groups: [tokens] },
    );
    expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: `Remove ${label}` })).toBeOnTheScreen();
  },
);

it('[075 S8] [075 S13] [281 S8] uses an explicit name for removal and preserves custom content', async () => {
  function CompanyLabel() {
    return <Text>ACME</Text>;
  }
  await renderThemed(
    <KiChip type="input" removable label="Acme" accessibilityLabel="Acme headquarters">
      <CompanyLabel />
    </KiChip>,
    { groups: [tokens] },
  );
  expect(screen.getByText('ACME')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Remove Acme headquarters' })).toBeOnTheScreen();
});

it('[075 S1] lets a completion callback read the committed uncontrolled selection', async () => {
  const completion = jest.fn(
    () => state(screen.getByRole('togglebutton', { name: 'Urgent' })).checked,
  );
  await renderThemed(
    <KiChip type="filter" onKiChange={completion}>
      Urgent
    </KiChip>,
    { groups: [tokens] },
  );
  await fireEvent(screen.getByRole('togglebutton', { name: 'Urgent' }), 'accessibilityTap');
  expect(completion).toHaveBeenCalledTimes(1);
  expect(completion).toHaveReturnedWith(true);
});

it.each([
  ['sm', 24],
  ['md', 32],
] as const)('[075 S18] paints %s at %i dp within a 44 dp target', async (size, height) => {
  await renderThemed(
    <View style={{ width: 320 }}>
      <KiChip testID="standalone-chip" size={size}>
        Marketing
      </KiChip>
    </View>,
    { groups: [tokens], theme: (settings) => selectNativeTheme({ ...settings, fontScale: 1 }) },
  );
  const button = screen.getByRole('togglebutton', { name: 'Marketing' });
  expect(screen.getByTestId('standalone-chip')).toHaveStyle({
    alignSelf: 'flex-start',
    minHeight: 44,
  });
  expect(button).toHaveStyle({ minWidth: 44, minHeight: 44, paddingVertical: (44 - height) / 2 });
  expect(labelPaint('Marketing')).toHaveStyle({ minHeight: height, borderWidth: 1 });
});

it.each([
  ['sm', 34, 44],
  ['md', 50, 50],
] as const)(
  '[075 S18] expands the %s paint for 200%% text within the smallest accessible target',
  async (size, paintHeight, targetHeight) => {
    await renderThemed(
      <KiChip testID="standalone-chip" size={size}>
        Marketing
      </KiChip>,
      {
        groups: [tokens],
        theme: (settings) => selectNativeTheme({ ...settings, fontScale: 2 }),
      },
    );
    expect(screen.getByTestId('standalone-chip')).toHaveStyle({ minHeight: targetHeight });
    expect(screen.getByRole('togglebutton', { name: 'Marketing' })).toHaveStyle({
      minHeight: targetHeight,
      minWidth: 44,
      paddingVertical: (targetHeight - paintHeight) / 2,
    });
    expect(labelPaint('Marketing')).toHaveStyle({ minHeight: paintHeight, borderWidth: 1 });
  },
);

it.each(['light', 'dark'] as const)(
  '[075 S11] [075 S18] paints the selected label and check inside a contrasting pill in %s',
  async (scheme) => {
    await renderThemed(<KiChip selected>Design</KiChip>, { groups: [tokens], scheme });
    const button = screen.getByRole('togglebutton', { name: 'Design' });
    const label = screen.getByText('Design');
    const pill = labelPaint('Design');
    const check = first(
      pill.queryAll((node) => node.type.startsWith('RNSVGGroup') && node.props.stroke != null),
    );
    const fill = String(styles(pill).backgroundColor);
    const card = scheme === 'light' ? '#ffffff' : '#181613';
    expect(button.children).toContain(pill);
    expect(formContrast(String(styles(label).color), fill, card)).toBeGreaterThanOrEqual(4.5);
    expect(formContrast(svgStrokeColor(check), fill, card)).toBeGreaterThanOrEqual(3);
  },
);

it('[075 S13] paints one borderless input chip around its remove action', async () => {
  await renderThemed(
    <KiChip type="input" removable>
      Europe
    </KiChip>,
    { groups: [tokens] },
  );
  const remove = screen.getByRole('button', { name: 'Remove Europe' });
  const pill = first(
    hosts('View').filter(
      (node) => styles(node).position === 'absolute' && styles(node).backgroundColor !== undefined,
    ),
  );
  expect(styles(pill)).toMatchObject({ borderWidth: 0, backgroundColor: '#f3f0eb' });
  expect(labelPaint('Europe')).toHaveStyle({ backgroundColor: '#f3f0eb' });
  expect(styles(remove)).toMatchObject({ minHeight: 44, minWidth: 44 });
  expect(styles(remove).backgroundColor).toBeUndefined();
  expect(pill.parent).toBe(remove.parent);
  await fireEvent(remove, 'pressIn');
  expect(styles(pill).transform).toEqual([{ scale: 0.98 }]);
  await fireEvent(remove, 'pressOut');
  expect(styles(pill).transform).toBeUndefined();
});

it.each([false, true])(
  '[075 S11] applies press feedback respecting reduced motion (%s)',
  async (reducedMotion) => {
    await renderThemed(<KiChip>Marketing</KiChip>, {
      groups: [tokens],
      theme: (options) => selectNativeTheme({ ...options, reducedMotion }),
    });
    const button = screen.getByRole('togglebutton', { name: 'Marketing' });
    const painted = () => styles(labelPaint('Marketing'));
    const base = painted().backgroundColor;
    await fireEvent(button, 'pressIn');
    expect(painted().backgroundColor).not.toBe(base);
    expect(painted().transform).toEqual(reducedMotion ? undefined : [{ scale: 0.98 }]);
  },
);
