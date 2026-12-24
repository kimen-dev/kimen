// @native:ki-slider
// @spec:102-ki-slider
// @spec:281-react-native-form-composites

import { KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Platform } from 'react-native';
import { KiSlider } from '@kimen/react-native/ki-slider';
import { tokens } from '@kimen/react-native/theme/onmars/ki-slider';
import { hosts, renderThemed, styles, themed, state } from './support.js';

const groups = [tokens];
const event = (pageX: number, pageY = 0) => ({
  nativeEvent: { pageX, pageY, locationX: pageX, locationY: pageY },
});

async function layout() {
  const scale = hosts('View').find(
    (view) => typeof view.props.onLayout === 'function' && styles(view).alignItems === 'center',
  );
  if (!scale) throw new Error('Missing layout surface');
  await fireEvent(scale, 'layout', {
    nativeEvent: { layout: { width: 100, height: 100, x: 0, y: 0 } },
  });
}

it('[102 S1] previews changes before release and commits once', async () => {
  const input = jest.fn();
  const change = jest.fn();
  await renderThemed(<KiSlider label="Volume" value={20} onInput={input} onChange={change} />, {
    groups,
  });
  await layout();
  const thumb = screen.getByRole('adjustable', { name: 'Volume' });
  await fireEvent(thumb, 'responderGrant', event(20));
  await fireEvent(thumb, 'responderMove', event(55));
  expect(input).toHaveBeenLastCalledWith({ value: 55 });
  expect(change).not.toHaveBeenCalled();
  await fireEvent(thumb, 'responderRelease', event(55));
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ value: 55 });
});

it('[102 S2] [102 S3] [102 S4] [102 S10] [281 S4] names formatted, bounded intervals and handles accessibility steps in order', async () => {
  const events: unknown[] = [];
  await renderThemed(
    <KiSlider
      range
      label="Price"
      minimumLabel="from"
      maximumLabel="to"
      format="currency"
      currency="EUR"
      lang="en"
      value="2,3"
      max={4}
      onInput={(value) => events.push(['input', value])}
      onChange={(value) => events.push(['change', value])}
    />,
    { groups },
  );
  const first = screen.getByRole('adjustable', { name: 'Price from' });
  const last = screen.getByRole('adjustable', { name: 'Price to' });
  expect(first.props.accessibilityValue).toEqual({ min: 0, max: 3, now: 2, text: '€2.00' });
  expect(last.props.accessibilityValue).toMatchObject({ min: 2 });
  expect(styles(first)).toMatchObject({ width: 44, height: 44 });
  await fireEvent(first, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(events).toEqual([
    ['input', { value: '3,3' }],
    ['change', { value: '3,3' }],
  ]);
  await fireEvent(last, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(events.slice(2)).toEqual([
    ['input', { value: '2,4' }],
    ['change', { value: '2,4' }],
  ]);
});

it('[102 S8] [102 S9] adjusts upward in a vertical view and positions centered RTL fill logically', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const change = jest.fn();
  const view = await renderThemed(
    <KiSlider orientation="vertical" value={20} onChange={change} />,
    { groups },
  );
  await layout();
  const thumb = screen.getByRole('adjustable');
  await fireEvent(thumb, 'responderGrant', event(0, 80));
  await fireEvent(thumb, 'responderMove', event(0, 50));
  await fireEvent(thumb, 'responderRelease', event(0, 50));
  expect(change).toHaveBeenCalledWith({ value: 50 });

  await view.rerender(themed(<KiSlider centered value={20} />, { groups }));
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([expect.objectContaining({ start: '20%', width: '30%' })]),
  );
});

it('[102 S7] [102 S14] [102 S15] tracks themed fill and keeps disabled adjustment unavailable', async () => {
  const change = jest.fn();
  await renderThemed(<KiSlider disabled value={9} onChange={change} />, {
    groups,
    tokens: {
      'ki-slider-fill-bg': '#123456',
      'ki-slider-track-bg': '#e5e5e5',
      'ki-slider-thumb-radius': 3,
      'ki-slider-thumb-disabled-bg': '#789abc',
    },
  });
  const paint = hosts('View').map(styles);
  expect(paint).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ backgroundColor: '#e5e5e5' }),
      expect.objectContaining({ backgroundColor: '#789abc', borderRadius: 3 }),
    ]),
  );
  expect(paint.filter((view) => view.backgroundColor === '#e5e5e5')).toEqual([
    expect.objectContaining({ borderColor: undefined, borderWidth: undefined }),
    expect.objectContaining({ borderColor: undefined, borderWidth: undefined }),
  ]);
  expect(paint.some((view) => view.backgroundColor === '#123456')).toBe(false);
  expect(paint.find((view) => view.backgroundColor === '#789abc')?.boxShadow).toBeUndefined();
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(change).not.toHaveBeenCalled();
});

it('[102 S4] exposes integer Android step units for a fractional slider range', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  await renderThemed(
    <KiSlider min={0.1} max={0.9} step={0.1} value={0.5} lang="en" onChange={change} />,
    { groups },
  );
  const control = screen.getByRole('adjustable');
  expect(control.props.accessibilityValue).toEqual({ min: 0, max: 8, now: 4, text: '0.5' });
  await fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(change.mock.calls).toEqual([[{ value: 0.6 }]]);
});

it('[102 S1] [102 S4] commits once after a controlled host echoes every preview', async () => {
  const change = jest.fn();
  const input = jest.fn();
  function Controlled() {
    const [value, setValue] = useState<number | string>(20);
    return (
      <KiSlider
        value={value}
        onChange={change}
        onInput={(detail) => {
          input(detail);
          setValue(detail.value);
        }}
      />
    );
  }
  await renderThemed(<Controlled />, { groups });
  await layout();
  const thumb = screen.getByRole('adjustable');
  await fireEvent(thumb, 'responderGrant', event(20));
  await fireEvent(thumb, 'responderMove', event(40));
  await fireEvent(thumb, 'responderMove', event(65));
  expect(input.mock.calls).toEqual([[{ value: 40 }], [{ value: 65 }]]);
  expect(change).not.toHaveBeenCalled();
  await fireEvent(thumb, 'responderRelease', event(65));
  await fireEvent(thumb, 'responderRelease', event(65));
  expect(change.mock.calls).toEqual([[{ value: 65 }]]);
});

it('[102 S5] [102 S6] submits scalar and range shapes and restores the uncontrolled start', async () => {
  const form = await renderAuthoredForm(
    <>
      <KiSlider name="amount" label="Amount" min={0} max={10} />
      <KiSlider name="range" label="Range" range value="2,7" min={0} max={10} />
    </>,
    groups,
  );
  const amount = screen.getByRole('adjustable', { name: 'Amount' });
  await fireEvent(amount, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { amount: 1, range: '2,7' } });
  await form.reset();
  expect(await form.entries()).toEqual([
    ['amount', 0],
    ['range', '2,7'],
  ]);
});

it('[102 S12] inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiSlider name="choice" label="Choice" value={3} />
    </KiFormFieldset>,
    groups,
  );
  expect(state(screen.getByRole('adjustable', { name: 'Choice' })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('[102 S5] submits the displayed slider position while a drag is active', async () => {
  const form = await renderAuthoredForm(<KiSlider name="amount" value={20} />, groups);
  await layout();
  const thumb = screen.getByRole('adjustable');
  await fireEvent(thumb, 'responderGrant', event(20));
  await fireEvent(thumb, 'responderMove', event(65));
  expect(thumb.props.accessibilityValue).toMatchObject({ now: 65 });
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { amount: 65 } });
});

it('[102 S7] places the value beside its label and regular marks outside the rail', async () => {
  await renderThemed(<KiSlider label="Volume" value={60} marks={5} />, { groups });
  const label = screen.getByText('Volume');
  const value = screen.getByText('60');
  expect(label.parent).toBe(value.parent);
  expect(styles(label.parent ?? label)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  expect(
    hosts('View').filter((host) => styles(host).top === 6 && styles(host).width === 1),
  ).toHaveLength(6);
});

it('[102 S17] dims the label of a disabled control', async () => {
  const theme = { groups: [tokens], tokens: { 'ki-text-base-em': '#abcdef' } };
  const view = await renderThemed(<KiSlider label="Quality" value={20} />, theme);
  expect(styles(screen.getByText('Quality')).color).not.toBe('#abcdef');
  await view.rerender(themed(<KiSlider label="Quality" value={20} disabled />, theme));
  expect(styles(screen.getByText('Quality')).color).toBe('#abcdef');
  expect(styles(screen.getByText('20')).color).toBe('#abcdef');
  expect(state(screen.getByText('Quality')).disabled).toBe(true);
});
