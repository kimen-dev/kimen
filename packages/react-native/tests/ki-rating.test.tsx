// @native:ki-rating
// @spec:120-ki-rating

import { KiForm, KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { increasedTheme } from './visual-contrast.fixture.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { KiRating } from '@kimen/react-native/ki-rating';
import { tokens } from '@kimen/react-native/theme/onmars/ki-rating';
import { hosts, paint, renderThemed, styles, themed, state } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

it('S4 S5 S6 S9 S16 announces one adjustable score and performs bounded steps', async () => {
  const change = jest.fn();
  const view = await renderThemed(
    <KiRating label="Quality" value={2} max={3} precision={0.5} onKiChange={change} />,
    { groups: [tokens] },
  );
  const control = screen.getByRole('adjustable', { name: 'Quality' });
  expect(control.props.accessibilityValue).toEqual({ min: 0, max: 3, now: 2, text: '2 of 3' });
  await fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenLastCalledWith({ value: 2.5 });

  await view.rerender(
    themed(<KiRating label="Quality" value={3} max={3} onKiChange={change} />, {
      groups: [tokens],
    }),
  );
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(change).toHaveBeenCalledTimes(1);
});

it.each([
  { direction: 'ltr', x: 8 },
  { direction: 'rtl', x: 36 },
] as const)(
  'S2 S3 S7 S17 commits a half step from a touch-sized target in $direction',
  async ({ direction, x }) => {
    jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    const change = jest.fn();
    await renderThemed(<KiRating label="Quality" precision={0.5} onKiChange={change} />, {
      groups: [tokens],
    });
    const target = hosts('View').find((host) => styles(host).minHeight === 44);
    if (!target) throw new Error('Missing 44 dp rating target');
    await fireEvent.press(target, { nativeEvent: { locationX: x } });
    expect(change).toHaveBeenLastCalledWith({ value: 0.5 });
    await fireEvent.press(target, { nativeEvent: { locationX: 44 - x } });
    expect(change).toHaveBeenLastCalledWith({ value: 1 });
  },
);

it('S1 S8 S20 shows read-only half-step artwork with a passive accessible image', async () => {
  await renderThemed(
    <KiRating
      readonly
      label="Quality"
      value={1.5}
      max={2}
      iconName="heart"
      optionLabel="{value} hearts"
      optionSingularLabel="{value} heart"
    />,
    { groups: [tokens] },
  );
  expect(screen.getByRole('image', { name: 'Quality, Rated 1.5 out of 2' }).props.focusable).toBe(
    false,
  );
  expect(screen.queryByRole('adjustable')).toBeNull();
  expect(hosts('RNSVGSvgView')).toHaveLength(3);
});

it('S18 S19 diagnoses an unavailable glyph and stale star labels in development', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await renderThemed(<KiRating label="Quality" iconName="not-registered" />, { groups: [tokens] });
  expect(hosts('RNSVGSvgView')).toHaveLength(5);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('uses star'));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('option-singular-label'));
});

it.each(
  nativeThemeNames.flatMap((name) =>
    (['light', 'dark'] as const).flatMap((scheme) =>
      ([undefined, 'primary', 'neutral'] as const).map((tone) => ({ name, scheme, tone })),
    ),
  ),
)(
  'S14 S15 S21 S22 S23 S24 uses the generated $name $scheme $tone palette',
  async ({ name, scheme, tone }) => {
    await renderThemed(
      <KiRating label="Quality" {...(tone === undefined ? {} : { tone })} value={1} max={2} />,
      {
        theme: themeSelector(name),
        groups: themeGroups(name, 'ki-rating'),
        scheme,
      },
    );
    const paths = hosts('RNSVGGroup');
    expect(paths[0]?.props.fill).toBeDefined();
    expect(paint(paths[0]?.props.fill)).not.toEqual(paint(paths[1]?.props.fill));
  },
);

it('S9 lets a completion callback read the committed uncontrolled rating', async () => {
  const completion = jest.fn(
    () => screen.getByRole('adjustable').props.accessibilityValue as unknown,
  );
  await renderThemed(<KiRating label="Quality" precision={0.5} onKiChange={completion} />, {
    groups: [tokens],
  });
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(completion).toHaveBeenCalledTimes(1);
  expect(completion).toHaveReturnedWith(expect.objectContaining({ now: 0.5 }));
});

it('S25 S26 keeps rejected scores app-owned and reports repeated star presses', async () => {
  const activate = jest.fn();
  const change = jest.fn();
  const example = (value: number) => (
    <KiRating
      controlled
      label="Quality"
      value={value}
      onKiActivate={activate}
      onKiChange={change}
    />
  );
  const theme = { groups: [tokens] };
  const view = await renderThemed(example(1), theme);
  const current = () => screen.getByRole('adjustable').props.accessibilityValue;
  const target = () => hosts('View').filter((host) => styles(host).minHeight === 44)[1];
  const pressTwo = async () => {
    const second = target();
    if (!second) throw new Error('Missing second rating choice');
    await fireEvent.press(second, { nativeEvent: { locationX: 22 } });
  };
  await pressTwo();
  expect(current()).toMatchObject({ now: 1 });
  await view.rerender(themed(example(1), theme));
  await pressTwo();
  expect(current()).toMatchObject({ now: 1 });

  await view.rerender(themed(example(2), theme));
  expect(current()).toMatchObject({ now: 2 });
  await pressTwo();
  expect(current()).toMatchObject({ now: 2 });
  expect(activate.mock.calls).toEqual([
    [{ current: 1, proposed: 2 }],
    [{ current: 1, proposed: 2 }],
    [{ current: 2, proposed: 2 }],
  ]);
  expect(change).not.toHaveBeenCalled();
});

it('S28 localizes the unanswered hint, adjustable score and read-only name', async () => {
  const example = (value: number, readonly = false) => (
    <KiRating
      label="Valoración"
      value={value}
      readonly={readonly}
      required
      scoreLabel="Nota {value} de {max}"
      ratedLabel="Nota {value} de {max}"
      requiredMessage="Elige una nota."
    />
  );
  const theme = { groups: [tokens] };
  const view = await renderThemed(example(0), theme);
  const rating = () => screen.getByRole('adjustable', { name: 'Valoración' });
  expect(rating().props.accessibilityHint).toBe('Elige una nota.');
  expect(rating().props.accessibilityValue).toMatchObject({ text: 'Nota 0 de 5' });
  await view.rerender(themed(example(1), theme));
  expect(rating().props.accessibilityValue).toMatchObject({ text: 'Nota 1 de 5' });
  await view.rerender(themed(example(3, true), theme));
  expect(screen.getByRole('image', { name: 'Valoración, Nota 3 de 5' })).toBeVisible();
});

it.each([
  { value: 5, actionName: 'increment' },
  { value: 0, actionName: 'decrement' },
])('S5 S26 ignores $actionName at the adjustable limit $value', async ({ value, actionName }) => {
  const activate = jest.fn();
  const change = jest.fn();
  await renderThemed(
    <KiRating
      controlled
      label="Quality"
      value={value}
      onKiActivate={activate}
      onKiChange={change}
    />,
    { groups: [tokens] },
  );
  const rating = screen.getByRole('adjustable', { name: 'Quality' });
  await fireEvent(rating, 'accessibilityAction', { nativeEvent: { actionName } });
  expect(rating.props.accessibilityValue).toMatchObject({ now: value });
  expect(activate).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
});

it('S10 S11 S12 requires a rating, submits the chosen score and resets to no rating', async () => {
  const form = await renderAuthoredForm(<KiRating name="quality" label="Quality" required />, [
    tokens,
  ]);
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  await fireEvent(screen.getByRole('adjustable', { name: /Quality/u }), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { quality: 1 } });
  await form.reset();
  expect(await form.entries()).toEqual([]);
});

it('S13 inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiRating name="choice" label="Choice" value={3} required />
    </KiFormFieldset>,
    [tokens],
  );
  expect(state(screen.getByRole('adjustable', { name: 'Choice' })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('S15 preserves three filled stars and two visible outlined stars in increased contrast', async () => {
  await renderThemed(<KiRating label="Quality" value={3} max={5} />, {
    groups: themeGroups('onmars', 'ki-rating'),
    theme: increasedTheme,
  });
  const marks = hosts('RNSVGGroup');
  const palette = themeGroups('onmars', 'ki-rating')[0]?.select({ increasedContrast: true });
  const off = palette?.['ki-rating-off-fg'];
  const on = palette?.['ki-rating-on-fg'];
  expect(marks).toHaveLength(5);
  expect(marks.map(({ props }) => paint(props.fill))).toEqual([
    paint(on),
    paint(on),
    paint(on),
    paint('transparent'),
    paint('transparent'),
  ]);
  expect(marks.slice(3).map(({ props }) => paint(props.stroke))).toEqual([paint(off), paint(off)]);
});

it('S8 S10 S11 excludes a named rating when switched to read-only and restores editable participation', async () => {
  const submitted = jest.fn();
  const theme = {
    groups: themeGroups(
      'onmars',
      'ki-form',
      'ki-rating',
      'ki-button',
      'ki-icon',
      'ki-icon-button',
      'ki-spinner',
    ),
  };
  const example = (readonly: boolean) => (
    <KiForm onKiSubmit={submitted}>
      <KiRating name="quality" label="Quality" value={3} required readonly={readonly} />
    </KiForm>
  );
  const view = await renderThemed(example(false), theme);
  const submit = () => fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  await submit();
  expect(submitted).toHaveBeenLastCalledWith({ values: { quality: 3 } });
  await view.rerender(themed(example(true), theme));
  await submit();
  expect(submitted).toHaveBeenLastCalledWith({ values: {} });
  await view.rerender(themed(example(false), theme));
  await submit();
  expect(submitted).toHaveBeenLastCalledWith({ values: { quality: 3 } });
});

it('S29 dims the label of a disabled control', async () => {
  const theme = { groups: [tokens], tokens: { 'ki-text-base-em': '#abcdef' } };
  const view = await renderThemed(<KiRating label="Quality" />, theme);
  expect(styles(screen.getByText('Quality')).color).not.toBe('#abcdef');
  await view.rerender(themed(<KiRating label="Quality" disabled />, theme));
  expect(styles(screen.getByText('Quality')).color).toBe('#abcdef');
});
