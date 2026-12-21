// @native:ki-select
// @spec:005-ki-select
// @spec:281-react-native-form-composites

import { KiForm, KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { computeAriaValue } from '@testing-library/react-native/dist/helpers/accessibility';
import { useSyncExternalStore } from 'react';
import { I18nManager, Text } from 'react-native';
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
import { themeGroups, themeSelector } from './theme-support.js';
import type * as MockNativeHost from './timeline-host-mock.js';

jest.mock('react-native/Libraries/Text/Text', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('Text'),
}));

const groups = [tokens];

it.each([
  { name: 'null', result: null },
  { name: 'an empty string', result: '' },
  { name: 'false', result: false },
])(
  '[005 S8] [005 S12] [005 S27] uses the option value when a custom caption returns $name',
  async ({ result }) => {
    const change = jest.fn();
    let visible = false;
    const listeners = new Set<() => void>();
    const subscribe = (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    };
    const updateCaption = (show: boolean) =>
      act(() => {
        visible = show;
        for (const listener of listeners) listener();
      });
    function Caption() {
      return useSyncExternalStore(subscribe, () => visible) ? <Text>I</Text> : result;
    }
    await renderThemed(
      <KiSelect label="Company" onChange={change}>
        <KiOption value="company-001">
          <Caption />
        </KiOption>
      </KiSelect>,
      { groups },
    );
    const trigger = () => screen.getByRole('combobox', { name: 'Company' });
    await fireEvent.press(trigger());
    const row = () => screen.getByRole('option', { name: 'company-001' });
    async function reportIOSLine(target: ReturnType<typeof row>) {
      const [caption] = target.queryAll((node) => typeof node.props.onTextLayout === 'function');
      if (!caption) throw new Error('Missing native caption layout target');
      await fireEvent(caption, 'textLayout', { nativeEvent: { lines: [{ text: 'I' }] } });
    }
    // UIKit may report an I for an empty paragraph.
    expect(within(row()).getByText('company-001')).toBeOnTheScreen();
    await reportIOSLine(row());
    expect(within(row()).getByText('company-001')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByDisplayValue(''), 'company');
    expect(screen.getByDisplayValue('company')).toBeOnTheScreen();
    await fireEvent.press(row());
    expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
    expect(within(trigger()).getByText('company-001')).toBeOnTheScreen();
    await reportIOSLine(trigger());
    expect(within(trigger()).getByText('company-001')).toBeOnTheScreen();

    await updateCaption(true);
    await reportIOSLine(trigger());
    expect(within(trigger()).getByText('I')).toBeOnTheScreen();
    expect(within(trigger()).queryByText('company-001')).toBeNull();

    await updateCaption(false);
    await reportIOSLine(trigger());
    expect(within(trigger()).getByText('company-001')).toBeOnTheScreen();
  },
);

it('[005 S8] displays the declared label when a custom option renders nothing', async () => {
  function EmptyCaption() {
    return null;
  }
  await renderThemed(
    <KiSelect label="Company" value="company-001">
      <KiOption value="company-001" label="Acme">
        <EmptyCaption />
      </KiOption>
    </KiSelect>,
    { groups },
  );
  const trigger = screen.getByRole('combobox', { name: 'Company' });
  expect(within(trigger).getByText('Acme')).toBeOnTheScreen();
  await fireEvent.press(trigger);
  expect(within(screen.getByRole('option', { name: 'Acme' })).getByText('Acme')).toBeOnTheScreen();
});

it('[005 S8] keeps a hidden-caption choice actionable without speaking the caption', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSelect label="Company" onChange={change}>
      <KiOption value="company-001">
        <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          Internal name
        </Text>
      </KiOption>
    </KiSelect>,
    { groups },
  );
  const trigger = () => screen.getByRole('combobox', { name: 'Company' });
  await fireEvent.press(trigger());
  await fireEvent.press(screen.getByRole('option', { name: 'Company 1' }));
  expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
  expect(computeAriaValue(trigger()).text).toBeUndefined();
});

it('[005 S1] [005 S8] [005 S11] [005 S12] keeps the legacy empty value for an authored custom caption without a value', async () => {
  const onChange = jest.fn();
  function CompanyCaption() {
    return <Text>Acme Corporation</Text>;
  }
  await renderThemed(
    <KiSelect label="Company" onChange={onChange}>
      <KiOption>
        <CompanyCaption />
      </KiOption>
    </KiSelect>,
    { groups },
  );
  await fireEvent.press(screen.getByRole('combobox'));
  const option = screen.getByRole('option', { name: 'Acme Corporation' });
  expect(within(option).getByText('Acme Corporation')).toBeOnTheScreen();
  await fireEvent.press(option);
  expect(onChange.mock.calls).toEqual([[{ value: '' }]]);
  expect(within(screen.getByRole('combobox')).getByText('Acme Corporation')).toBeOnTheScreen();
});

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

it.each([
  { optionValue: undefined, mainValue: 'Europe (ID)' },
  { optionValue: '', mainValue: '' },
])(
  '[005 S11] [005 S12] retains the main-branch submitted value "$mainValue"',
  async ({ optionValue, mainValue }) => {
    const onChange = jest.fn();
    const entry = (
      <KiOption {...(optionValue === undefined ? {} : { value: optionValue })}>
        Europe<Text style={{ display: 'none' }}> (ID)</Text>
      </KiOption>
    );
    const picker = (saved: boolean) => (
      <KiSelect
        label="Region"
        placeholder="Choose"
        onChange={onChange}
        {...(saved ? { value: mainValue } : {})}
      >
        {entry}
      </KiSelect>
    );
    const view = await renderThemed(picker(false), { groups });
    await fireEvent.press(screen.getByRole('combobox'));
    await fireEvent.press(screen.getByRole('option', { name: 'Europe' }));
    expect(onChange.mock.calls).toEqual([[{ value: mainValue }]]);
    await view.unmount();
    await renderThemed(picker(true), { groups });
    expect(within(screen.getByRole('combobox')).getByText('Europe')).toBeOnTheScreen();
  },
);

it('[005 S1] [005 S2] [005 S7] [005 S8] [005 S11] [005 S12] [005 S22] [005 S23] commits one focusable option with input before change', async () => {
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

it('[005 S3] [005 S5] [005 S25] reconciles the roster and a silent controlled update on one mount', async () => {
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

it('[005 S34] distinguishes an explicit empty value from an omitted value', async () => {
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

it.each([
  { value: 'eu', submitted: 'eu' },
  { value: undefined, submitted: 'EuropeDecoration' },
])(
  '[005 S8] uses the accessible option name for a selected value of $submitted',
  async ({ value, submitted }) => {
    const change = jest.fn();
    await renderThemed(
      <KiSelect label="Region" onChange={change}>
        <KiOption {...(value === undefined ? {} : { value })}>
          <Text importantForAccessibility="no">
            Europe<Text accessibilityElementsHidden>Decoration</Text>
          </Text>
        </KiOption>
      </KiSelect>,
      { groups },
    );
    await fireEvent.press(screen.getByRole('combobox', { name: 'Region' }));
    await fireEvent.press(screen.getByRole('option', { name: 'Europe' }));
    expect(change).toHaveBeenCalledWith({ value: submitted });
    expect(screen.getByRole('combobox', { name: 'Region' })).toHaveAccessibilityValue({
      text: 'Europe',
    });
  },
);

it('[005 S1] [005 S8] [005 S27] searches authored text through a custom caption and submits its value', async () => {
  const change = jest.fn();
  function Caption({ children }: { children: string }) {
    return <Text>{children}</Text>;
  }
  await renderThemed(
    <KiSelect label="Company" onChange={change}>
      <KiOption value="company-001">
        <Caption>Acme Corporation</Caption>
      </KiOption>
    </KiSelect>,
    { groups },
  );
  const trigger = () => screen.getByRole('combobox');
  await fireEvent.press(trigger());
  await fireEvent.changeText(screen.getByDisplayValue(''), 'Acme');
  expect(screen.getByDisplayValue('Acme')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('option', { name: 'Acme Corporation' }));
  expect(within(trigger()).getByText('Acme Corporation')).toBeOnTheScreen();
  expect(trigger()).toHaveAccessibilityValue({ text: 'Acme Corporation' });
  expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
});

it('[005 S1] [005 S8] [005 S27] uses the visible option label for display and typeahead', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSelect label="Region" onChange={change}>
      <KiOption value="country-001">
        <Text accessibilityLabel="United States">US</Text>
        <Text style={{ display: 'none' }}> (internal)</Text>
      </KiOption>
    </KiSelect>,
    { groups },
  );
  const trigger = () => screen.getByRole('combobox', { name: 'Region' });
  await fireEvent.press(trigger());
  const row = screen.getByRole('option', { name: 'United States' });
  expect(within(row).getByText('US')).toBeOnTheScreen();
  // Fabric builds the attributed string from all virtual Text runs it receives.
  expect(within(row).queryByText(/internal/u, { includeHiddenElements: true })).toBeNull();
  await fireEvent.changeText(screen.getByDisplayValue(''), 'US');
  const typed = screen.queryByDisplayValue('US')?.props.value;
  await fireEvent.press(row);
  expect(change).toHaveBeenCalledWith({ value: 'country-001' });
  expect(trigger()).toHaveAccessibilityValue({ text: 'United States' });
  expect({
    visible: within(trigger()).queryByText('US')?.props.children,
    typed,
  }).toEqual({ visible: 'US', typed: 'US' });
});

it.each([
  { first: 'AC', label: 'ACME' },
  { first: 'AC ', label: 'AC ME' },
])(
  '[005 S1] [005 S8] preserves rendered whitespace in the inline option name $label',
  async ({ first, label }) => {
    const change = jest.fn();
    await renderThemed(
      <KiSelect label="Company" onChange={change}>
        <KiOption value="company-001">
          <Text>{first}</Text>
          <Text>ME</Text>
        </KiOption>
      </KiSelect>,
      { groups },
    );
    const trigger = () => screen.getByRole('combobox', { name: 'Company' });
    await fireEvent.press(trigger());
    expect(screen.getByText(label)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('option', { name: label }));
    expect(change).toHaveBeenCalledWith({ value: 'company-001' });
    expect(within(trigger()).getByText(label)).toBeOnTheScreen();
    expect(trigger()).toHaveAccessibilityValue({ text: label });
  },
);

it.each([
  { kind: 'omitted', children: undefined },
  { kind: 'conditional', children: false },
  { kind: 'empty fragment', children: <>{null}</> },
])(
  '[005 S1] [005 S8] [005 S27] uses the same value label for $kind option content',
  async ({ children }) => {
    const change = jest.fn();
    await renderThemed(
      <KiSelect label="Company" onChange={change}>
        <KiOption value="ACME">{children}</KiOption>
      </KiSelect>,
      { groups },
    );
    const trigger = () => screen.getByRole('combobox', { name: 'Company' });
    await fireEvent.press(trigger());
    const row = screen.getByRole('option', { name: 'ACME' });
    const visible = within(row).queryByText('ACME')?.props.children;
    await fireEvent.changeText(screen.getByDisplayValue(''), 'AC');
    const typed = screen.queryByDisplayValue('AC')?.props.value;
    await fireEvent.press(row);
    expect(change).toHaveBeenCalledWith({ value: 'ACME' });
    expect(trigger()).toHaveAccessibilityValue({ text: 'ACME' });
    expect({
      row: visible,
      trigger: within(trigger()).queryByText('ACME')?.props.children,
      typed,
    }).toEqual({ row: 'ACME', trigger: 'ACME', typed: 'AC' });
  },
);

it.each([false, true])(
  '[005 S1] [005 S7] [005 S8] [005 S27] [281 S7] preserves an authored option component with explicit labels %s',
  async (named) => {
    const change = jest.fn();
    function CompanyLabel() {
      return <Text>Acme Corporation</Text>;
    }
    await renderThemed(
      <KiSelect label="Company" onChange={change}>
        <KiOption
          value="company-001"
          {...(named ? { label: 'Acme', accessibilityLabel: 'Acme headquarters' } : {})}
        >
          <CompanyLabel />
        </KiOption>
      </KiSelect>,
      { groups },
    );
    const trigger = () => screen.getByRole('combobox', { name: 'Company' });
    await fireEvent.press(trigger());
    const row = named
      ? screen.getByRole('option', { name: 'Acme headquarters' })
      : screen.getByRole('option');
    expect(within(row).getByText('Acme Corporation')).toBeOnTheScreen();
    await fireEvent.press(row);
    expect(change).toHaveBeenCalledWith({ value: 'company-001' });
    expect(within(trigger()).getByText(named ? 'Acme' : 'Acme Corporation')).toBeOnTheScreen();
    if (named) expect(trigger()).toHaveAccessibilityValue({ text: 'Acme headquarters' });
  },
);

it('[005 S9] [005 S20] [005 S27] discards on scrim, Back, accessibility escape and explicit close', async () => {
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

it('[005 S6] [005 S17] [005 S18] [005 S19] [005 S29] [005 S30] [005 S31] applies dark theme, RTL and distinct focus and modal tokens', async () => {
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
  '[005 S25] follows React reconciliation when a selected row is removed and reinserted (keyed=%s)',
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

it('[005 S25] keeps a controlled duplicate and resolves its value when that row leaves', async () => {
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
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
  await view.rerender(themed(sample(true), { groups }));
  expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
  expect(change.mock.calls).toEqual([[{ value: 'eu' }]]);
});

it('[005 S7] [005 S23] [005 S27] paints the initial row, advances repeated prefixes and refines from the highlight', async () => {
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
  '[005 S1] [005 S25] retains the second duplicate when React reconciles rows in place (keyed=%s)',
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

it('[005 S1] [005 S25] resolves a controlled duplicate whose live value no longer matches', async () => {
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

it('[005 S13] [005 S14] [005 S15] [005 S24] omits an empty select, requires a choice and restores the initial choice', async () => {
  const form = await renderAuthoredForm(
    <KiSelect name="region" label="Region" required errorText="Choose a region">
      {options}
    </KiSelect>,
    groups,
  );
  expect(await form.entries()).toEqual([]);
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Region: Choose a region' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('combobox', { name: 'Region Required' }));
  await fireEvent.press(screen.getByRole('option', { name: 'Europe' }));
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { region: 'eu' } });
  await form.reset();
  expect(await form.entries()).toEqual([]);
});

it('[005 S16] inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiSelect name="choice" label="Choice" value="eu" required>
        {options}
      </KiSelect>
    </KiFormFieldset>,
    groups,
  );
  expect(state(screen.getByRole('combobox', { name: 'Choice Required' })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('[005 S29] uses the themed trigger fill while the pointer is over it', async () => {
  await renderThemed(<KiSelect label="Region">{options}</KiSelect>, {
    groups,
    tokens: { 'ki-select-hover-bg': '#332244' },
  });
  const control = screen.getByLabelText('Region');
  const rest = styles(control).backgroundColor;
  await fireEvent(control, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(control).backgroundColor).toBe('#332244');
  await fireEvent(control, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(control).backgroundColor).toBe(rest);
});

it('[005 S22] draws the shared focus ring on the open typeahead field', async () => {
  await renderThemed(<KiSelect label="Region">{options}</KiSelect>, {
    groups,
    tokens: { 'ki-focus-ring-color': '#226699' },
  });
  await fireEvent.press(screen.getByRole('combobox', { name: 'Region' }));
  const editor =
    hosts('TextInput').find((host) => host.props.accessibilityLabel === 'Region') ??
    hosts('AndroidTextInput').find((host) => host.props.accessibilityLabel === 'Region');
  expect(editor).toBeDefined();
  if (!editor) throw new Error('Missing native typeahead');
  await fireEvent(editor, 'focus');
  expect(styles(editor)).toMatchObject({ outlineColor: '#226699', outlineWidth: 2 });
  await fireEvent(editor, 'blur');
  expect(styles(editor).outlineWidth).toBeUndefined();
});

it('[005 S35] hides the label from view and keeps it as the field name', async () => {
  await renderThemed(
    <KiSelect label="Request kind" labelHidden>
      <KiOption value="a">Invoice</KiOption>
    </KiSelect>,
    { groups },
  );
  expect(screen.queryByText('Request kind')).toBeNull();
  expect(screen.getByRole('combobox', { name: 'Request kind' })).toBeOnTheScreen();
});

it('[005 S7] [005 S17] keeps the selected tint as the typeahead highlight moves', async () => {
  await renderThemed(
    <KiSelect label="Country" value="France">
      <KiOption>France</KiOption>
      <KiOption>Spain</KiOption>
    </KiSelect>,
    { groups: themeGroups('onmars', 'ki-select', 'ki-option') },
  );
  await fireEvent.press(screen.getByRole('combobox'));
  const selected = screen.getByRole('option', { name: 'France' });
  expect(styles(selected).backgroundColor).toBe('#ffebe5');
  await fireEvent.changeText(screen.getByDisplayValue(''), 's');
  expect(styles(selected).backgroundColor).toBe('#ffebe5');
  expect(styles(screen.getByRole('option', { name: 'Spain' })).backgroundColor).not.toBe('#ffebe5');
});

it('[005 S17] uses the Material 3 bottom indicator and elevation', async () => {
  await renderThemed(<KiSelect label="Country">{options}</KiSelect>, {
    theme: themeSelector('material3'),
    groups: themeGroups('material3', 'ki-select'),
  });
  const trigger = styles(screen.getByRole('combobox'));
  expect(trigger).toMatchObject({ borderTopWidth: 0, borderStartWidth: 0, borderEndWidth: 0 });
  expect(trigger.borderBottomWidth).toBeGreaterThan(0);
  expect(trigger.boxShadow).toEqual(
    expect.arrayContaining([expect.objectContaining({ blurRadius: expect.any(Number) })]),
  );
});

it('[005 S7] [005 S17] keeps the tint for schema-owned fallback rows without an option theme group', async () => {
  await renderThemed(
    <KiForm
      schema={{
        type: 'object',
        properties: { country: { type: 'string', title: 'Country', enum: ['France', 'Spain'] } },
      }}
      value={{ country: 'France' }}
    />,
    { groups: themeGroups('onmars', 'ki-form', 'ki-select') },
  );
  await fireEvent.press(await screen.findByRole('combobox'));
  const selected = screen.getByRole('option', { name: 'France' });
  expect(styles(selected).backgroundColor).toBe('#ffebe5');
  await fireEvent.changeText(screen.getByDisplayValue(''), 's');
  expect(styles(selected).backgroundColor).toBe('#ffebe5');
});
