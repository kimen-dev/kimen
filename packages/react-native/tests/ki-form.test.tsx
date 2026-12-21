// @native:ki-form
// @spec:217-ki-form
// @spec:281-react-native-form-composites

import { KiNumberInput } from '@kimen/react-native/ki-number-input';
import { tokens as numberTokens } from '@kimen/react-native/theme/onmars/ki-number-input';
import { KiInput } from '@kimen/react-native/ki-input';
import { tokens as inputTokens } from '@kimen/react-native/theme/onmars/ki-input';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, I18nManager, TextInput, View } from 'react-native';
import type { ComponentRef } from 'react';
import { KiForm, KiFormFieldset, useKiForm, useKiFormField } from '@kimen/react-native/ki-form';
import type {
  KiFormContent,
  KiFormField,
  KiFormSchema,
  KiNativeFormController,
  KiNativeFormFile,
} from '@kimen/react-native/ki-form';
import { tokens } from '@kimen/react-native/theme/onmars/ki-form';
import { themeGroups, themeSelector } from './theme-support.js';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { announce, controlPaint, first, hosts, renderThemed, styles, themed } from './support.js';

const groups = [tokens, select];
const prototypeNames = ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf'];
const firstFile: KiNativeFormFile = {
  name: 'routes.csv',
  type: 'text/csv',
  size: 23,
  uri: 'file:///routes.csv',
};
const secondFile: KiNativeFormFile = {
  name: 'map.png',
  type: 'image/png',
  size: 1024,
  uri: 'file:///map.png',
};

function FileField({ name, file }: { name: string; file: KiNativeFormFile }) {
  useKiFormField({ name, value: file });
  return null;
}

function SubmitOnCommit({ active }: { active: boolean }) {
  const form = useKiForm();
  const submitted = useRef(false);
  useLayoutEffect(() => {
    if (!active || !form || submitted.current) return;
    submitted.current = true;
    form.submit();
  }, [active, form]);
  return null;
}

function TextField({
  name,
  initial,
  required,
  tag,
}: {
  name: string;
  initial: string;
  required?: boolean;
  tag?: number;
}) {
  const [value, setValue] = useState(initial);
  const target = useRef<ComponentRef<typeof TextInput>>(null);
  const { submit, error } = useKiFormField({
    name,
    value,
    target,
    validate: () => (required && value === '' ? 'Enter a value' : ''),
    reset: () => {
      setValue(initial);
    },
  });
  return (
    <TextInput
      ref={(node) => {
        if (node && tag)
          Object.defineProperty(node, 'canonical', {
            configurable: true,
            value: { nativeTag: tag },
          });
        target.current = node;
      }}
      accessibilityLabel={name}
      accessibilityHint={error}
      value={value}
      onChangeText={setValue}
      onSubmitEditing={submit}
    />
  );
}

it('[217 S1] [217 S3] [217 S6] validates and submits prototype-named answers while editors suspend', async () => {
  const editor = jest.spyOn(
    (TextInput as unknown as { prototype: { render: () => unknown } }).prototype,
    'render',
  );
  const properties: KiFormSchema['properties'] = Object.fromEntries(
    prototypeNames.map((name) => [name, { type: 'string' as const }]),
  );
  const answers: KiFormContent = Object.fromEntries(
    prototypeNames.map((name) => [name, `Answer for ${name}`]),
  );
  const cases = [
    ...prototypeNames.map((name) => ({
      label: `Missing ${name}`,
      required: [name],
      value: {},
      valid: false,
    })),
    { label: 'Empty optional', required: [], value: {}, valid: true },
    { label: 'Answered optional', required: [], value: answers, valid: true },
    { label: 'Answered required', required: prototypeNames, value: answers, valid: true },
  ].map((scenario) => ({
    ...scenario,
    controller: { current: null as KiNativeFormController | null },
    submit: jest.fn(),
    respond: jest.fn(),
    beforeEditors: undefined as Promise<readonly [boolean, unknown]> | undefined,
  }));
  function Wizard({ scenario }: { scenario: (typeof cases)[number] }) {
    useLayoutEffect(() => {
      const current = scenario.controller.current;
      if (!current) throw new Error('Missing controller');
      expect(editor).not.toHaveBeenCalled();
      scenario.beforeEditors = Promise.all([current.validate(false), current.getFormData()]);
      current.submit();
    }, []);
    return (
      <KiForm
        formRef={scenario.controller}
        onKiSubmit={scenario.submit}
        onKiRespond={scenario.respond}
        value={scenario.value}
        schema={{
          type: 'object',
          required: scenario.required,
          properties,
        }}
      />
    );
  }
  await renderThemed(
    <>
      {cases.map((scenario) => (
        <Wizard key={scenario.label} scenario={scenario} />
      ))}
    </>,
    { groups },
  );
  for (const { beforeEditors, valid, value, submit, respond } of cases) {
    expect(await beforeEditors).toEqual([valid, Object.entries(value)]);
    expect(submit.mock.calls).toEqual(valid ? [[{ values: value }]] : []);
    expect(respond.mock.calls).toEqual(valid ? [[{ action: 'accept', content: value }]] : []);
  }
  expect(await screen.findAllByDisplayValue('Answer for valueOf')).toHaveLength(2);
});

it('[217 S1] [217 S2] [281 S6] submits ordered files, scalar values and repeated names through the keyboard', async () => {
  const submit = jest.fn();
  const controller = { current: null as KiNativeFormController | null };
  await renderThemed(
    <KiForm heading="Routes" onKiSubmit={submit} formRef={controller}>
      <FileField name="routes" file={firstFile} />
      <TextField name="mixed" initial="North" />
      <FileField name="mixed" file={secondFile} />
    </KiForm>,
    { groups },
  );
  await fireEvent(screen.getByLabelText('mixed'), 'submitEditing');
  await waitFor(() => {
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit).toHaveBeenCalledWith({
      values: { routes: firstFile, mixed: ['North', secondFile] },
    });
  });
  expect(await controller.current?.getFormData()).toEqual([
    ['routes', firstFile],
    ['mixed', 'North'],
    ['mixed', secondFile],
  ]);
});

it('[217 S3] [217 S4] [217 S5] reveals errors in order, requests focus and resets authored values', async () => {
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  const spoken = announce();
  const submit = jest.fn();
  await renderThemed(
    <KiForm fieldGrid onKiSubmit={submit}>
      <TextField name="First" initial="" required tag={421} />
      <TextField name="Second" initial="" required tag={422} />
    </KiForm>,
    { groups, tokens: { 'ki-form-gap': 13 } },
  );
  await fireEvent.changeText(screen.getByLabelText('Second'), 'Changed');
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  expect(await screen.findByRole('button', { name: 'First: Enter a value' })).toBeTruthy();
  expect(focus).toHaveBeenCalledWith(421);
  expect(spoken).toHaveBeenCalledWith('Check the following fields', { queue: true });
  expect(submit).not.toHaveBeenCalled();
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([expect.objectContaining({ gap: 13, flexWrap: 'wrap' })]),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.getByLabelText('Second').props.value).toBe('');
  expect(screen.queryByText('Check the following fields')).toBeNull();
});

it('[217 S3] consecutive validations replace the error summary and pending focus', async () => {
  const controller = { current: null as KiNativeFormController | null };
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const validate = jest.fn<() => string>().mockReturnValue('Amount required');
  function Field() {
    const target = useRef<ComponentRef<typeof TextInput>>(null);
    useKiFormField({ name: 'Amount', target, validate });
    return (
      <TextInput
        accessibilityLabel="Amount"
        ref={(node) => {
          if (node)
            Object.defineProperty(node, 'canonical', {
              value: { nativeTag: 321 },
              configurable: true,
            });
          target.current = node;
        }}
      />
    );
  }
  await renderThemed(
    <KiForm formRef={controller}>
      <Field />
    </KiForm>,
    { groups },
  );
  const current = controller.current;
  if (!current) throw new Error('Missing controller');
  await act(async () => {
    expect(await current.validate(false)).toBe(false);
  });
  expect(screen.getByText('Check the following fields')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Amount: Amount required' })).toBeTruthy();

  await act(async () => {
    const before = current.validate();
    validate.mockReturnValue('');
    const after = current.validate(false);
    expect(await Promise.all([before, after])).toEqual([false, true]);
  });
  expect(screen.queryByText('Check the following fields')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Amount: Amount required' })).toBeNull();
  expect(focus).not.toHaveBeenCalled();
});

it.each(['validate', 'getFormData'] as const)(
  '[217 S3] %s rejects errors from an immediate field read',
  async (method) => {
    const formRef = { current: null as KiNativeFormController | null };
    const error = new Error('Authored field failed');
    const fail = jest.fn(() => {
      throw error;
    });
    const caught = jest.fn();
    function AuthoredField() {
      useKiFormField(
        method === 'validate'
          ? { name: 'Amount', validate: fail }
          : {
              name: 'Amount',
              get value() {
                return fail();
              },
            },
      );
      return null;
    }
    await renderThemed(
      <KiForm formRef={formRef}>
        <AuthoredField />
      </KiForm>,
      { groups },
    );
    const controller = formRef.current;
    if (!controller) throw new Error('Missing controller');

    const result = controller[method]().catch(caught);
    expect(fail).toHaveBeenCalledTimes(1);
    await result;
    expect(caught.mock.calls).toEqual([[error]]);
  },
);

it('[217 S3] retains errors across equivalent renders and clears only changed or removed fields', async () => {
  const form = (heading: string, update = false) => (
    <KiForm
      heading={heading}
      requiredFieldLabel="Check this value"
      minLengthLabel="Use at least {limit} characters"
      schema={{
        type: 'object',
        required: update ? ['Amount'] : ['Amount', 'Note'],
        properties: {
          Amount: { type: 'number' },
          Code: { type: 'string', minLength: update ? 1 : 4 },
          ...(update ? {} : { Note: { type: 'string' as const } }),
        },
      }}
      value={{ Code: 'x' }}
    />
  );
  const view = await renderThemed(form('Before'), { groups });
  await screen.findByLabelText(/^Amount/u);
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  const amountError = { name: 'Amount: Check this value' };
  const codeError = { name: 'Code: Use at least 4 characters' };
  const noteError = { name: 'Note: Check this value' };
  expect(screen.getByRole('button', amountError)).toBeTruthy();

  await view.rerender(themed(form('New heading'), { groups }));
  expect(screen.getByText('Check the following fields')).toBeTruthy();
  expect(screen.getByLabelText('Amount Check this value').props.accessibilityHint).toBe(
    'Check this value',
  );
  expect(screen.getByRole('button', amountError)).toBeTruthy();
  expect(screen.getByRole('button', codeError)).toBeTruthy();
  expect(screen.getByRole('button', noteError)).toBeTruthy();

  await view.rerender(themed(form('New heading', true), { groups }));
  expect(screen.getByRole('button', amountError)).toBeTruthy();
  expect(screen.queryByRole('button', codeError)).toBeNull();
  expect(screen.queryByRole('button', noteError)).toBeNull();
});

it('[217 S3] reconciles choice errors by allowed values and uses the latest field title', async () => {
  const form = (field: KiFormField) => (
    <KiForm
      requiredFieldLabel="Choose an allowed route"
      schema={{ type: 'object', properties: { route: field } }}
      value={{ route: 'missing' }}
    />
  );
  const view = await renderThemed(
    form({ type: 'string', title: 'Route', enum: ['north', 'south'] }),
    { groups },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  expect(screen.getByRole('button', { name: 'Route: Choose an allowed route' })).toBeTruthy();

  await view.rerender(
    themed(
      form({
        type: 'string',
        title: 'Destination',
        oneOf: [
          { const: 'south', title: 'South' },
          { const: 'north', title: 'North' },
        ],
      }),
      { groups },
    ),
  );
  expect(screen.getByRole('button', { name: 'Destination: Choose an allowed route' })).toBeTruthy();

  await view.rerender(
    themed(form({ type: 'string', title: 'Destination', enum: ['missing'] }), { groups }),
  );
  expect(screen.queryByText('Check the following fields')).toBeNull();
});

it('[217 S6] responds with typed schema values', async () => {
  const respond = jest.fn();
  await renderThemed(
    <KiForm
      onKiRespond={respond}
      schema={{
        type: 'object',
        properties: {
          copies: { type: 'integer', title: 'Copies', default: 1 },
          approved: { type: 'boolean', title: 'Approved', default: false },
          date: { type: 'string', title: 'Date', format: 'date', default: '2026-12-03' },
        },
      }}
    />,
    { groups },
  );
  const field = await screen.findByLabelText('Copies');
  await fireEvent.changeText(field, '4');
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  await waitFor(() => {
    expect(respond).toHaveBeenCalledWith({
      action: 'accept',
      content: { copies: 4, approved: false, date: '2026-12-03' },
    });
  });
});

it('[217 S6] submits before a parent rerenders with equivalent schema values', async () => {
  const controller = { current: null as KiNativeFormController | null };
  const submit = jest.fn();
  const schema = { type: 'object', properties: { amount: { type: 'number' } } } as const;
  const form = (heading: string) => (
    <KiForm
      formRef={controller}
      heading={heading}
      onKiSubmit={submit}
      schema={schema}
      value={{ amount: 12 }}
    />
  );
  const view = await renderThemed(form('Before'), { groups });
  await screen.findByDisplayValue('12');
  jest.useFakeTimers();
  try {
    await act(async () => {
      controller.current?.submit();
      await view.rerender(themed(form('After'), { groups }));
    });
    expect(submit.mock.calls).toEqual([[{ values: { amount: 12 } }]]);
  } finally {
    jest.useRealTimers();
  }
});

it('[217 S6] retained controller methods use the latest committed form', async () => {
  const formRef = { current: null as KiNativeFormController | null };
  const oldSubmit = jest.fn();
  const onKiSubmit = jest.fn();
  const onKiRespond = jest.fn();
  const view = await renderThemed(
    <KiForm
      formRef={formRef}
      schema={{
        type: 'object',
        required: ['Amount'],
        properties: { Amount: { type: 'number', minimum: 10 } },
      }}
      value={{ Amount: 2 }}
      onKiSubmit={oldSubmit}
    />,
    { groups },
  );
  const retained = formRef.current;
  if (!retained) throw new Error('Missing controller');
  const methods = { ...retained };

  await view.rerender(
    themed(
      <KiForm
        formRef={formRef}
        schema={{ type: 'object', required: ['Note'], properties: { Note: { type: 'string' } } }}
        value={{ Note: 'Ready' }}
        onKiSubmit={onKiSubmit}
        onKiRespond={onKiRespond}
      />,
      { groups },
    ),
  );
  await fireEvent.changeText(await screen.findByLabelText(/^Note/u), 'Latest draft');
  expect(await methods.getFormData()).toEqual([['Note', 'Latest draft']]);
  await act(async () => {
    expect(await methods.validate(false)).toBe(true);
    methods.submit();
  });
  expect(onKiSubmit.mock.calls).toEqual([[{ values: { Note: 'Latest draft' } }]]);
  expect(onKiRespond.mock.calls).toEqual([
    [{ action: 'accept', content: { Note: 'Latest draft' } }],
  ]);
  expect(oldSubmit).not.toHaveBeenCalled();

  await act(() => {
    methods.reset();
  });
  expect(await methods.getFormData()).toEqual([['Note', 'Ready']]);
  expect(formRef.current).toBe(retained);
  expect(formRef.current).toEqual(methods);
});

it('[217 S6] a descendant layout effect submits the replacement schema to the new callbacks', async () => {
  const previousSubmit = jest.fn();
  const previousRespond = jest.fn();
  const nextSubmit = jest.fn();
  const nextRespond = jest.fn();

  const count = { type: 'object', properties: { count: { type: 'integer' } } } as const;
  const note = { type: 'object', properties: { note: { type: 'string' } } } as const;
  const form = (active: boolean) => (
    <KiForm
      actions={<SubmitOnCommit active={active} />}
      schema={active ? note : count}
      value={active ? { note: 'West' } : { count: 9 }}
      onKiSubmit={active ? nextSubmit : previousSubmit}
      onKiRespond={active ? nextRespond : previousRespond}
    />
  );
  const view = await renderThemed(form(false), { groups });

  await view.rerender(themed(form(true), { groups }));

  expect(nextSubmit.mock.calls).toEqual([[{ values: { note: 'West' } }]]);
  expect(nextRespond.mock.calls).toEqual([[{ action: 'accept', content: { note: 'West' } }]]);
  expect(previousSubmit).not.toHaveBeenCalled();
  expect(previousRespond).not.toHaveBeenCalled();
});

it('[217 S3] keeps validation feedback when a descendant layout effect submits newly required fields', async () => {
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
      props.accessibilityLabel === 'City Required' ? 421 : 422,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  const spoken = announce();
  const submit = jest.fn();
  const respond = jest.fn();
  const properties = {
    city: { type: 'string', title: 'City' },
    postalCode: { type: 'string', title: 'Postal code' },
  } as const;
  const form = (required: boolean) => (
    <KiForm
      actions={<SubmitOnCommit active={required} />}
      schema={{ type: 'object', properties, required: required ? ['city', 'postalCode'] : [] }}
      onKiSubmit={submit}
      onKiRespond={respond}
    />
  );
  const view = await renderThemed(form(false), { groups });
  await screen.findByLabelText('City');
  expect(screen.queryByText('Check the following fields')).toBeNull();

  await view.rerender(themed(form(true), { groups }));

  expect(submit).not.toHaveBeenCalled();
  expect(respond).not.toHaveBeenCalled();
  expect(screen.getByText('Check the following fields')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'City: Required' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Postal code: Required' })).toBeTruthy();
  expect(screen.getByLabelText('City Required').props.accessibilityHint).toBe('Required');
  expect(screen.getByLabelText('Postal code Required').props.accessibilityHint).toBe('Required');
  expect(spoken).toHaveBeenCalledWith('Check the following fields', { queue: true });
  expect(focus.mock.calls).toEqual([[421]]);
});

it('[217 S3] [217 S6] validates and submits the current schema before native measurements arrive', async () => {
  const controller = { current: null as KiNativeFormController | null };
  const submit = jest.fn();
  const validate = jest.fn();
  const amount = {
    type: 'object',
    required: ['Amount'],
    properties: { Amount: { type: 'number' } },
  } as const;
  const note = {
    type: 'object',
    properties: { Note: { type: 'string', default: 'North' } },
  } as const;
  const form = (schema: KiFormSchema) => (
    <KiForm
      formRef={controller}
      onKiSubmit={submit}
      schema={schema}
      requiredFieldLabel="Enter an amount"
    />
  );
  const view = await renderThemed(form(amount), { groups });
  await screen.findByLabelText(/^Amount/u);
  jest.useFakeTimers();
  try {
    await act(() => {
      void controller.current?.validate(false).then(validate);
    });
    expect(validate.mock.calls).toEqual([[false]]);
    expect(screen.getByRole('button', { name: 'Amount: Enter an amount' })).toBeTruthy();

    await view.rerender(themed(form(note), { groups }));
    expect(screen.queryByRole('button', { name: 'Amount: Enter an amount' })).toBeNull();
    await act(() => {
      void controller.current?.validate(false).then(validate);
      controller.current?.submit();
    });
    expect(validate.mock.calls).toEqual([[false], [true]]);
    expect(submit.mock.calls).toEqual([[{ values: { Note: 'North' } }]]);
    expect(screen.queryByRole('button', { name: 'Amount: Enter an amount' })).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it('[217 S3] validates an authored number draft even when its registered value stays empty', async () => {
  const controller = { current: null as KiNativeFormController | null };
  const results = jest.fn();
  function AuthoredNumber() {
    const [draft, setDraft] = useState('');
    const target = useRef<ComponentRef<typeof TextInput>>(null);
    const number = draft === '' ? undefined : Number(draft);
    useKiFormField({
      name: 'Amount',
      target,
      value: Number.isFinite(number) ? number : undefined,
      validate: () => (draft === '' ? 'Amount required' : ''),
    });
    return (
      <TextInput
        ref={target}
        accessibilityLabel="Amount draft"
        value={draft}
        onChangeText={setDraft}
      />
    );
  }
  await renderThemed(
    <KiForm formRef={controller}>
      <AuthoredNumber />
    </KiForm>,
    { groups },
  );
  jest.useFakeTimers();
  try {
    await act(() => {
      void controller.current?.validate().then(results);
    });
    expect(results.mock.calls).toEqual([[false]]);
    expect(screen.getByRole('button', { name: 'Amount: Amount required' })).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Amount draft'), '-');
    await act(() => {
      void controller.current?.validate().then(results);
    });
    expect(results.mock.calls).toEqual([[false], [true]]);
    expect(screen.queryByRole('button', { name: 'Amount: Amount required' })).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it.each([
  ['de-DE', '1,234'],
  ['en-US', '1.234'],
  ['fr-FR', '1,234'],
])('[217 S6] round-trips a localized numeric prefill in %s', async (language, displayed) => {
  const NumberFormat = Intl.NumberFormat;
  const locale = jest
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation((locales, options) => new NumberFormat(locales ?? language, options));
  try {
    const submit = jest.fn();
    const respond = jest.fn();
    await renderThemed(
      <KiForm
        onKiSubmit={submit}
        onKiRespond={respond}
        schema={{
          type: 'object',
          properties: { amount: { type: 'number', title: 'Amount', default: 1.234 } },
        }}
      />,
      { groups },
    );
    const input = await screen.findByLabelText('Amount');
    const prefill = String(input.props.value);
    await fireEvent.changeText(input, `${prefill.slice(0, -1)}5`);
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => {
      expect(submit).toHaveBeenCalledWith({ values: { amount: 1.235 } });
      expect(respond).toHaveBeenCalledWith({ action: 'accept', content: { amount: 1.235 } });
    });
    expect(prefill).toBe(displayed);
  } finally {
    locale.mockRestore();
  }
});

it.each([
  { type: 'number', draft: '   ', required: true, error: 'Enter an amount' },
  { type: 'number', draft: '   ', required: false },
  { type: 'number', draft: '0x10', required: false, error: 'Enter an amount' },
  { type: 'number', draft: '1,5', required: true, value: 1.5 },
  { type: 'integer', draft: '1,5', required: true, error: 'Enter a whole number' },
] as const)('[217 S3] [217 S6] validates a numeric schema draft in de-DE: %j', async (scenario) => {
  const NumberFormat = Intl.NumberFormat;
  const locale = jest
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation((locales, options) => new NumberFormat(locales ?? 'de-DE', options));
  try {
    const controller = { current: null as KiNativeFormController | null };
    const submit = jest.fn();
    const respond = jest.fn();
    await renderThemed(
      <KiForm
        formRef={controller}
        onKiSubmit={submit}
        onKiRespond={respond}
        requiredFieldLabel="Enter an amount"
        integerLabel="Enter a whole number"
        schema={{
          type: 'object',
          required: scenario.required ? ['amount'] : [],
          properties: { amount: { type: scenario.type, title: 'Amount' } },
        }}
      />,
      { groups },
    );
    await fireEvent.changeText(await screen.findByLabelText(/^Amount/u), scenario.draft);
    const values = 'value' in scenario ? { amount: scenario.value } : {};
    expect(await controller.current?.getFormData()).toEqual(Object.entries(values));
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    if ('error' in scenario) {
      expect(await screen.findByRole('button', { name: `Amount: ${scenario.error}` })).toBeTruthy();
      expect(submit).not.toHaveBeenCalled();
      expect(respond).not.toHaveBeenCalled();
    } else {
      await waitFor(() => {
        expect(submit).toHaveBeenCalledWith({ values });
        expect(respond).toHaveBeenCalledWith({ action: 'accept', content: values });
      });
    }
  } finally {
    locale.mockRestore();
  }
});

it.each([
  [{ type: 'string', enum: ['Train', 'Bus'] }, 'Other'],
  [{ type: 'string', format: 'email' }, 'not-an-email'],
  [{ type: 'string', format: 'email' }, 'ſ@example.org'],
  [{ type: 'string', format: 'email' }, 'K@example.org'],
  [{ type: 'string', format: 'email' }, '\u00a0alice@example.org'],
  [{ type: 'string', format: 'date' }, '2026-02-30'],
] as const)(
  '[217 S3] [217 S6] omits invalid schema prefills from form data and blocks submit: %s',
  async (field, value) => {
    const submit = jest.fn();
    const respond = jest.fn();
    const controller = { current: null as KiNativeFormController | null };
    await renderThemed(
      <KiForm
        formRef={controller}
        schema={{ type: 'object', properties: { route: field } }}
        value={{ route: value }}
        onKiRespond={respond}
        onKiSubmit={submit}
      />,
      { groups },
    );
    expect(await controller.current?.getFormData()).toEqual([]);
    await act(async () => {
      expect(await controller.current?.validate(false)).toBe(false);
      controller.current?.submit();
    });
    expect(submit).not.toHaveBeenCalled();
    expect(respond).not.toHaveBeenCalled();
  },
);

it.each(['container', 'field', 'read'] as const)(
  '[217 S1] [217 S3] [217 S6] reads current field order on demand after %s',
  async (trigger) => {
    const controller = { current: null as KiNativeFormController | null };
    const submit = jest.fn();
    const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
    const measured = jest.fn();
    const y = { text: 0, file: 44 };
    let invalid = false;
    function Field({ file }: { file: boolean }) {
      const target = useRef<ComponentRef<typeof TextInput>>(null);
      const kind = file ? 'file' : 'text';
      const { onLayout } = useKiFormField({
        name: 'route',
        label: kind,
        target,
        value: file ? firstFile : 'North',
        validate: () => (invalid ? 'Enter a route' : ''),
      });
      return (
        <View>
          <TextInput
            ref={(node) => {
              target.current = node;
              if (!node) return;
              Object.defineProperty(node, 'canonical', {
                configurable: true,
                value: { nativeTag: file ? 252 : 251 },
              });
              node.measureLayout = (_form, success) => {
                measured(kind);
                const position = y[kind];
                queueMicrotask(() => {
                  success(0, position, 44, 44);
                });
              };
            }}
            accessibilityLabel={kind}
            onLayout={onLayout}
          />
        </View>
      );
    }
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
    try {
      await renderThemed(
        <KiForm formRef={controller} onKiSubmit={submit}>
          <Field file={false} />
          <Field file />
        </KiForm>,
        { groups },
      );
      const current = controller.current;
      if (!current) throw new Error('Missing controller');
      const firstOrder = [
        ['route', 'North'],
        ['route', firstFile],
      ];
      expect(await current.getFormData()).toEqual(firstOrder);
      await act(() => jest.advanceTimersByTimeAsync(17));
      measured.mockClear();

      y.text = 44;
      y.file = 0;
      if (trigger === 'read') {
        await act(() => jest.advanceTimersByTimeAsync(4 * 17));
        expect(measured).not.toHaveBeenCalled();
      } else {
        const view =
          trigger === 'container'
            ? hosts('View').find((node) => styles(node).flexDirection === 'column')
            : screen.getByLabelText('file');
        if (!view) throw new Error('Missing layout target');
        const event = { nativeEvent: { layout: { x: 0, y: 0, width: 44, height: 44 } } };
        await fireEvent(view, 'layout', event);
        await fireEvent(view, 'layout', event);
      }
      expect(measured).not.toHaveBeenCalled();
      expect(await current.getFormData()).toEqual([
        ['route', firstFile],
        ['route', 'North'],
      ]);
      expect(measured.mock.calls).toEqual([['text'], ['file']]);
      await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
      expect(submit).toHaveBeenCalledWith({ values: { route: [firstFile, 'North'] } });
      invalid = true;
      await act(async () => {
        expect(await current.validate()).toBe(false);
      });
      expect(focus).toHaveBeenLastCalledWith(252);
    } finally {
      jest.useRealTimers();
    }
  },
);

it.each(['read', 'submit', 'validate'] as const)(
  '[217 S1] [217 S3] [217 S6] uses fresh visual order on the first %s after an ancestor moves fields',
  async (trigger) => {
    const controller = { current: null as KiNativeFormController | null };
    const submit = jest.fn();
    const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
    const measured = jest.fn();
    const y = { text: 0, file: 44 };
    let invalid = false;
    function Field({ file }: { file: boolean }) {
      const target = useRef<ComponentRef<typeof TextInput>>(null);
      const kind = file ? 'file' : 'text';
      const { onLayout } = useKiFormField({
        name: 'route',
        label: kind,
        target,
        value: file ? firstFile : 'North',
        validate: () => (invalid ? 'Enter a route' : ''),
      });
      return (
        <View>
          <TextInput
            ref={(node) => {
              target.current = node;
              if (!node) return;
              Object.defineProperty(node, 'canonical', {
                configurable: true,
                value: { nativeTag: file ? 252 : 251 },
              });
              node.measureLayout = (_form, success) => {
                measured(kind);
                const position = y[kind];
                queueMicrotask(() => {
                  success(0, position, 44, 44);
                });
              };
            }}
            accessibilityLabel={kind}
            onLayout={onLayout}
          />
        </View>
      );
    }
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
    try {
      await renderThemed(
        <KiForm formRef={controller} onKiSubmit={submit}>
          <Field file={false} />
          <Field file />
        </KiForm>,
        { groups },
      );
      const current = controller.current;
      if (!current) throw new Error('Missing controller');
      const firstOrder = [
        ['route', 'North'],
        ['route', firstFile],
      ];
      expect(await current.getFormData()).toEqual(firstOrder);
      await act(() => jest.advanceTimersByTimeAsync(17));
      measured.mockClear();

      y.text = 44;
      y.file = 0;
      expect(measured).not.toHaveBeenCalled();
      if (trigger === 'read') {
        expect(await current.getFormData()).toEqual([
          ['route', firstFile],
          ['route', 'North'],
        ]);
      } else if (trigger === 'submit') {
        await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
        expect(submit).toHaveBeenCalledWith({ values: { route: [firstFile, 'North'] } });
      } else {
        invalid = true;
        await act(async () => {
          expect(await current.validate()).toBe(false);
        });
        expect(focus).toHaveBeenLastCalledWith(252);
      }
    } finally {
      jest.useRealTimers();
    }
  },
);

it.each(prototypeNames)(
  '[217 S1] [217 S3] [217 S6] treats %s as a field name in validation and both submission payloads',
  async (name) => {
    const controller = { current: null as KiNativeFormController | null };
    const submit = jest.fn();
    const respond = jest.fn();
    const form = (required: boolean, value?: string) => (
      <KiForm
        formRef={controller}
        onKiSubmit={submit}
        onKiRespond={respond}
        schema={{
          type: 'object',
          properties: { [name]: { type: 'string' } },
          required: required ? [name] : [],
        }}
        {...(value === undefined ? {} : { value: { [name]: value } })}
      />
    );
    const view = await renderThemed(form(true), { groups });
    await act(async () => {
      expect(await controller.current?.validate(false)).toBe(false);
      controller.current?.submit();
    });
    expect(await controller.current?.getFormData()).toEqual([]);
    expect(submit).not.toHaveBeenCalled();
    expect(respond).not.toHaveBeenCalled();

    await view.rerender(themed(form(false), { groups }));
    await act(async () => {
      expect(await controller.current?.validate(false)).toBe(true);
      controller.current?.submit();
    });
    expect(await controller.current?.getFormData()).toEqual([]);
    expect(submit).toHaveBeenLastCalledWith({ values: {} });
    expect(respond).toHaveBeenLastCalledWith({ action: 'accept', content: {} });

    await view.rerender(themed(form(false, 'Optional value'), { groups }));
    await act(async () => {
      expect(await controller.current?.validate(false)).toBe(true);
      controller.current?.submit();
    });
    expect(await controller.current?.getFormData()).toEqual([[name, 'Optional value']]);
    expect(submit).toHaveBeenLastCalledWith({ values: { [name]: 'Optional value' } });
    expect(respond).toHaveBeenLastCalledWith({
      action: 'accept',
      content: { [name]: 'Optional value' },
    });

    await view.rerender(themed(form(true, 'Required value'), { groups }));
    await act(async () => {
      expect(await controller.current?.validate(false)).toBe(true);
      controller.current?.submit();
    });
    expect(await controller.current?.getFormData()).toEqual([[name, 'Required value']]);
    expect(submit).toHaveBeenLastCalledWith({ values: { [name]: 'Required value' } });
    expect(respond).toHaveBeenLastCalledWith({
      action: 'accept',
      content: { [name]: 'Required value' },
    });
  },
);

it('[281 S11] reenables a nested field with its authored value after the outer fieldset becomes enabled', async () => {
  const controller = { current: null as KiNativeFormController | null };
  const form = (disabled: boolean) => (
    <KiForm formRef={controller}>
      <KiFormFieldset disabled={disabled}>
        <KiFormFieldset disabled={false}>
          <KiInput name="route" label="Route" defaultValue="North" />
        </KiFormFieldset>
      </KiFormFieldset>
    </KiForm>
  );
  const view = await renderThemed(form(true), { groups: [...groups, inputTokens] });
  expect(screen.getByLabelText('Route').props.editable).toBe(false);
  expect(await controller.current?.getFormData()).toEqual([]);
  await view.rerender(themed(form(false), { groups: [...groups, inputTokens] }));
  expect(screen.getByLabelText('Route').props.editable).toBe(true);
  expect(await controller.current?.getFormData()).toEqual([['route', 'North']]);
});

it.each(['replacement', 'unmount'] as const)(
  '[217 S1] [217 S3] discards the pre-commit submission snapshot on %s',
  async (change) => {
    const submitted = jest.fn();
    const controller = { current: null as KiNativeFormController | null };
    function Answer({ updated }: { updated: boolean }) {
      useKiFormField({ name: 'route', value: updated ? 'South' : 'North' });
      return null;
    }
    function DuringLayout() {
      const [updated, setUpdated] = useState(false);
      useLayoutEffect(() => {
        controller.current?.submit();
        setUpdated(true);
      }, []);
      if (updated && change === 'unmount') return null;
      return (
        <KiForm formRef={controller} onKiSubmit={submitted}>
          <Answer updated={updated} />
        </KiForm>
      );
    }
    await renderThemed(<DuringLayout />, { groups: [...groups, inputTokens] });
    expect(submitted.mock.calls).toEqual(
      change === 'unmount' ? [] : [[{ values: { route: 'South' } }]],
    );
  },
);

it.each([false, true])(
  '[217 S1] [217 S3] reads a reordered grid of mixed fields in authored order, RTL is %s',
  async (rtl) => {
    jest.replaceProperty(I18nManager, 'isRTL', rtl);
    const controller = { current: null as KiNativeFormController | null };
    const submit = jest.fn();
    const fields = [
      <KiInput key="text" name="answer" label="Text" required errorText="Required question" />,
      <KiNumberInput
        key="number"
        name="answer"
        label="Number"
        required
        errorText="Required question"
      />,
    ];
    const form = (move: boolean) => (
      <KiForm fieldGrid formRef={controller} onKiSubmit={submit}>
        {move ? [...fields].reverse() : fields}
      </KiForm>
    );
    const theme = { groups: [...groups, inputTokens, numberTokens] };
    const view = await renderThemed(form(false), theme);
    await view.rerender(themed(form(true), theme));
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    expect(
      screen
        .getAllByRole('button', { name: /Required question/u })
        .map((node) => node.props.accessibilityLabel),
    ).toEqual(['Number: Required question', 'Text: Required question']);
    await fireEvent.changeText(screen.getByRole('adjustable', { name: 'Number' }), '2');
    await fireEvent.changeText(screen.getByLabelText(/^Text \(required\)$/u), 'North');
    expect(await controller.current?.getFormData()).toEqual([
      ['answer', 2],
      ['answer', 'North'],
    ]);
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    expect(submit).toHaveBeenCalledWith({ values: { answer: [2, 'North'] } });
  },
);

it('[217 S3] keeps schema text entry at least 44 dp wide and high', async () => {
  await renderThemed(
    <KiForm schema={{ type: 'object', properties: { City: { type: 'string' } } }} />,
    { groups },
  );
  expect(await screen.findByLabelText('City')).toHaveStyle({ minWidth: 44, minHeight: 44 });
});

it('[217 S5] paints a density-scaled card and title-2 header with compact message spacing', async () => {
  await renderThemed(<KiForm heading="Contact details" message="Tell us about yourself" />, {
    groups,
    scheme: 'light',
    density: 'compact',
  });
  const form = screen.getByLabelText('Contact details');
  expect(styles(form)).toMatchObject({
    padding: 12,
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: '#ffffff',
  });
  const heading = screen.getByRole('heading', { name: 'Contact details' });
  expect(styles(heading)).toMatchObject({ fontSize: 18, fontWeight: 700 });
  expect(heading.parent).toBe(screen.getByText('Tell us about yourself').parent);
  expect(styles(heading.parent ?? heading).gap).toBeLessThan(16);
});

it('[217 S2] paints the built-in actions like the shared material3 buttons with only form tokens supplied', async () => {
  await renderThemed(<KiForm heading="Contact details" />, {
    theme: themeSelector('material3'),
    groups: themeGroups('material3', 'ki-form'),
    scheme: 'light',
  });
  const submit = screen.getByRole('button', { name: 'Submit' });
  const reset = screen.getByRole('button', { name: 'Reset' });
  expect(controlPaint(submit)).toMatchObject({ backgroundColor: '#6750a4', borderRadius: 9999 });
  expect(controlPaint(reset)).toMatchObject({ backgroundColor: '#f3edf7cc', borderRadius: 9999 });
  expect(styles(submit)).toMatchObject({ minHeight: 44, minWidth: 44 });
});

it('[217 S5] keeps explicit card and button theme overrides when the form group comes last', async () => {
  const card = first(themeGroups('onmars', 'ki-card'));
  const button = first(themeGroups('onmars', 'ki-button'));
  const cardOverride = {
    ...card,
    select: (options: Parameters<typeof card.select>[0]) => ({
      ...card.select(options),
      'ki-card-body-padding': 20,
    }),
  };
  const buttonOverride = {
    ...button,
    select: (options: Parameters<typeof button.select>[0]) => ({
      ...button.select(options),
      'ki-button-primary-neutral-rest-bg': '#2468aa',
    }),
  };
  await renderThemed(<KiForm heading="Contact details" />, {
    groups: [cardOverride, buttonOverride, tokens],
  });
  expect(styles(screen.getByLabelText('Contact details')).padding).toBe(20);
  expect(controlPaint(screen.getByRole('button', { name: 'Submit' })).backgroundColor).toBe(
    '#2468aa',
  );
});
