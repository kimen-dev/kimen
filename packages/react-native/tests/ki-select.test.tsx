// @native:ki-select
// @spec:005-ki-select

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
import { tokens } from '@kimen/react-native/theme/onmars/ki-select';
import {
  selectValueCases,
  updateChoices,
  type Choice,
} from '../../elements/browser-tests/fixtures/select-value-cases.js';
import { action, measurePanel, modal, modalContainer, scrim } from './overlay-support.js';
import { hosts, renderThemed, state, styles, themed } from './support.js';

const groups = [tokens];

it.each(selectValueCases.filter(({ webOnly }) => webOnly === undefined))(
  '$name',
  async ({ start, initialValue, expected, steps }) => {
    const input = jest.fn();
    const change = jest.fn();
    let value = initialValue;
    let choices = start;
    const element = () => (
      <KiSelect
        label="Country"
        placeholder="Choose"
        onInput={input}
        onChange={change}
        {...(value === undefined ? {} : { value })}
      >
        {choices.map((choice) => (
          <KiOption
            key={choice.id}
            {...(choice.value === undefined ? {} : { value: choice.value })}
          >
            {choice.label}
          </KiOption>
        ))}
      </KiSelect>
    );
    const view = await renderThemed(element(), { groups });
    const trigger = () => screen.getByRole('combobox');
    const choice = (id: string): Choice => {
      const current = choices.find((candidate) => candidate.id === id);
      if (!current) throw new Error(`Missing choice ${id}`);
      return current;
    };
    function check({ selected }: typeof expected) {
      expect(trigger().props.accessibilityValue).toMatchObject({
        text: selected === null ? 'Choose' : choice(selected).label.trim(),
      });
    }
    check(expected);
    for (const step of steps) {
      input.mockClear();
      change.mockClear();
      const op = step.operation;
      if (op.kind === 'choose') {
        await fireEvent.press(trigger());
        await fireEvent.press(screen.getByRole('option', { name: choice(op.id).label.trim() }));
      } else {
        if (op.kind === 'request' || op.kind === 'attribute') value = op.value;
        if (op.kind === 'replace' && op.request !== undefined) value = op.request;
        if (op.kind === 'release') value = undefined;
        choices = updateChoices(choices, op);
        await view.rerender(themed(element(), { groups }));
      }
      check(step.nativeExpected ?? step.expected);
      const expectedEvents = step.commit === undefined ? [] : [[{ value: step.commit }]];
      expect(input.mock.calls).toEqual(expectedEvents);
      expect(change.mock.calls).toEqual(expectedEvents);
    }
  },
);

const options = [
  <KiOption key="e" value="eu">
    Europe
  </KiOption>,
  <KiOption key="a" value="am" disabled>
    Americas
  </KiOption>,
  <KiOption key="p" value="ap">
    Asia Pacific
  </KiOption>,
];

it('S1 S2 S7 S8 S11 S12 S22 S23 commits one focusable option with input before change', async () => {
  const events: unknown[] = [];
  await renderThemed(
    <KiSelect
      label="Region"
      placeholder="Choose"
      onInput={(value) => events.push(['input', value])}
      onChange={(value) => events.push(['change', value])}
    >
      {options}
    </KiSelect>,
    { groups },
  );
  const trigger = screen.getByRole('combobox', { name: 'Region' });
  expect(trigger.props.accessibilityValue).toMatchObject({ text: 'Choose' });
  expect(screen.queryByRole('option')).toBeNull();
  await fireEvent.press(trigger);
  expect(state(trigger).expanded).toBe(true);
  expect(
    hosts('RCTScrollView').some(
      ({ props }) => props.role === 'list' && props.accessibilityLabel === 'Region',
    ),
  ).toBe(true);
  expect(screen.getByRole('option', { name: 'Europe' }).props.focusable).toBe(true);
  expect(screen.getByRole('option', { name: 'Americas' }).props.focusable).toBe(false);
  await fireEvent(screen.getByRole('option', { name: 'Europe' }), 'accessibilityTap');
  expect(events).toEqual([
    ['input', { value: 'eu' }],
    ['change', { value: 'eu' }],
  ]);
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
});

it('S3 S5 S25 reconciles the roster and a silent controlled update on one mount', async () => {
  const change = jest.fn();
  const component = (value: string, roster = options, disabled = false) => (
    <KiSelect
      label="Region"
      value={value}
      placeholder="Choose"
      disabled={disabled}
      onChange={change}
    >
      {roster}
    </KiSelect>
  );
  const view = await renderThemed(component('unknown'), { groups });
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Choose' });
  await view.rerender(themed(component('eu'), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
  await view.rerender(themed(component('eu', options.slice(1), true), { groups }));
  await fireEvent(screen.getByRole('combobox'), 'accessibilityTap');
  expect(screen.queryByRole('option')).toBeNull();
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Choose' });
  expect(change).not.toHaveBeenCalled();
});

it('S34 distinguishes an explicit empty value from an omitted value', async () => {
  const roster = <KiOption value="">All</KiOption>;
  await renderThemed(
    <>
      <KiSelect label="Explicit" placeholder="Choose" value="">
        {roster}
      </KiSelect>
      <KiSelect label="Omitted" placeholder="Choose">
        {roster}
      </KiSelect>
    </>,
    { groups },
  );
  expect(screen.getByRole('combobox', { name: 'Explicit' }).props.accessibilityValue).toMatchObject(
    { text: 'All' },
  );
  expect(screen.getByRole('combobox', { name: 'Omitted' }).props.accessibilityValue).toMatchObject({
    text: 'Choose',
  });
});

it('S9 S20 S27 discards on scrim, Back, accessibility escape and explicit close', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSelect label="Region" value="eu" onChange={change}>
      {options}
    </KiSelect>,
    { groups },
  );
  async function open() {
    await fireEvent.press(screen.getByRole('combobox'));
  }
  await open();
  const editor = screen.getByDisplayValue('');
  await fireEvent.changeText(editor, 'Asia');
  expect(styles(screen.getByRole('option', { name: 'Asia Pacific' })).backgroundColor).not.toBe(
    styles(screen.getByRole('option', { name: 'Europe' })).backgroundColor,
  );
  await fireEvent(modal(), 'requestClose');
  expect(screen.queryByRole('option')).toBeNull();
  await open();
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(screen.queryByRole('option')).toBeNull();
  await open();
  await fireEvent.press(action('Close'));
  expect(screen.queryByRole('option')).toBeNull();
  await open();
  measurePanel(10, 10, 250, 250);
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 1, locationY: 1 } });
  expect(screen.queryByRole('option')).toBeNull();
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
});

it('S6 S17 S18 S19 S29 S30 S31 applies dark theme, RTL and distinct focus and modal tokens', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(<KiSelect label="Region">{options}</KiSelect>, {
    groups,
    scheme: 'dark',
    tokens: { 'ki-select-min-inline-size': 173, 'ki-select-listbox-bg': '#123456' },
  });
  const trigger = screen.getByRole('combobox');
  expect(trigger.props.focusable).toBe(true);
  expect(styles(trigger).minWidth).toBe(173);
  await fireEvent(trigger, 'focus');
  expect(styles(trigger).outlineWidth).toBeGreaterThan(0);
  await fireEvent.press(trigger);
  expect(hosts('View').some((view) => styles(view).backgroundColor === '#123456')).toBe(true);
  expect(hosts('View').some((view) => styles(view).direction === 'rtl')).toBe(true);
});

it.each([false, true])(
  'S25 follows React reconciliation when a selected row is removed and reinserted (keyed=%s)',
  async (keyed) => {
    const change = jest.fn();
    const europe = keyed ? (
      <KiOption key="eu" value="eu">
        Europe
      </KiOption>
    ) : (
      <KiOption value="eu">Europe</KiOption>
    );
    const asia = keyed ? (
      <KiOption key="ap" value="ap">
        Asia
      </KiOption>
    ) : (
      <KiOption value="ap">Asia</KiOption>
    );
    const sample = (show: boolean) => (
      <KiSelect label="Region" placeholder="Choose" onChange={change}>
        {show ? [europe, asia] : [asia]}
      </KiSelect>
    );
    const view = await renderThemed(sample(true), { groups });
    await fireEvent.press(screen.getByRole('combobox'));
    await fireEvent.press(screen.getByRole('option', { name: 'Europe' }));
    expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
    await view.rerender(themed(sample(false), { groups }));
    expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
      text: keyed ? 'Choose' : 'Asia',
    });
    await view.rerender(themed(sample(true), { groups }));
    expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
      text: keyed ? 'Choose' : 'Europe',
    });
    expect(change.mock.calls).toEqual([[{ value: 'eu' }]]);
  },
);

it('S25 keeps the committed controlled duplicate until that row leaves', async () => {
  const change = jest.fn();
  const sample = (alternate: boolean) => (
    <KiSelect label="Region" value="eu" placeholder="Choose" onChange={change}>
      <KiOption key="e" value="eu">
        Europe
      </KiOption>
      {alternate && (
        <KiOption key="e2" value="eu">
          Europe by train
        </KiOption>
      )}
    </KiSelect>
  );
  const view = await renderThemed(sample(true), { groups });
  await fireEvent.press(screen.getByRole('combobox'));
  await fireEvent.press(screen.getByRole('option', { name: 'Europe by train' }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
    text: 'Europe by train',
  });
  await view.rerender(themed(sample(true), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
    text: 'Europe by train',
  });
  await view.rerender(themed(sample(false), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Choose' });
  await view.rerender(themed(sample(true), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Choose' });
  expect(change.mock.calls).toEqual([[{ value: 'eu' }]]);
});

it('S7 S23 S27 paints the initial row, advances repeated prefixes and refines from the highlight', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSelect label="Country" value="Albania" onChange={change}>
      <KiOption>Albania</KiOption>
      <KiOption>Alberta</KiOption>
      <KiOption>Algeria</KiOption>
    </KiSelect>,
    { groups },
  );
  await fireEvent.press(screen.getByRole('combobox'));
  const editor = screen.getByDisplayValue('');
  const row = (name: string) => screen.getByRole('option', { name });
  const rest = styles(row('Alberta')).backgroundColor;
  const marked = (name: string) => {
    expect(styles(row(name)).backgroundColor).not.toBe(rest);
  };
  marked('Albania');
  await fireEvent.changeText(editor, 'a');
  marked('Alberta');
  await fireEvent.changeText(editor, 'aa');
  marked('Algeria');
  await fireEvent.changeText(editor, 'al');
  marked('Algeria');
  expect(change).not.toHaveBeenCalled();
  await fireEvent(row('Algeria'), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ value: 'Algeria' }]]);
});

it.each([false, true])(
  'S1 S25 retains the second duplicate when React reconciles rows in place (keyed=%s)',
  async (keyed) => {
    const sample = (name: string) => (
      <KiSelect label="Route">
        {[1, 2].map((index) => {
          const label = `${name} ${String(index)}`;
          return keyed ? (
            <KiOption key={index} value="x">
              {label}
            </KiOption>
          ) : (
            <KiOption value="x">{label}</KiOption>
          );
        })}
      </KiSelect>
    );
    const view = await renderThemed(sample('Route'), { groups });
    await fireEvent.press(screen.getByRole('combobox'));
    await fireEvent.press(screen.getByRole('option', { name: 'Route 2' }));
    await view.rerender(themed(sample('Updated route'), { groups }));
    expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
      text: 'Updated route 2',
    });
  },
);

it('S1 S25 resolves a controlled duplicate whose live value no longer matches', async () => {
  const change = jest.fn();
  const sample = (value: string) => (
    <KiSelect label="Route" value="x" onChange={change}>
      <KiOption key="first" value="x">
        First route
      </KiOption>
      <KiOption key="second" value={value}>
        Second route
      </KiOption>
    </KiSelect>
  );
  const view = await renderThemed(sample('x'), { groups });
  await fireEvent.press(screen.getByRole('combobox'));
  await fireEvent.press(screen.getByRole('option', { name: 'Second route' }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
    text: 'Second route',
  });
  await view.rerender(themed(sample('y'), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
    text: 'First route',
  });
  await view.rerender(themed(sample('x'), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({
    text: 'First route',
  });
  expect(change.mock.calls).toEqual([[{ value: 'x' }]]);
});
