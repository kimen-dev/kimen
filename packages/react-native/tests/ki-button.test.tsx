// @native:ki-button
// @spec:002-ki-button
import { KiInput } from '@kimen/react-native/ki-input';
import { tokens as inputTokens } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as actionButton } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as actionSpinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { AuthoredField, renderAuthoredForm, renderPassiveForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Linking, Platform, Text } from 'react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import type { NativeThemeOptions } from '@kimen/react-native/theme';
import { tokens as buttonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as spinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { formContrast } from '../src/form-contrast.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { dispatchPointer, enablePressabilityPointerHover } from './pointer-support.js';
import { controlPaint, renderThemed, styles, themed, svgHost, first, state } from './support.js';

const name = 'Save changes';
const button = () => screen.getByRole('button', { name });
const painted = (role: 'button' | 'link' | 'togglebutton' = 'button') =>
  styles(
    first(
      screen
        .getByRole(role)
        .queryAll(
          (node) =>
            typeof styles(node).backgroundColor === 'string' &&
            typeof styles(node).borderWidth === 'number',
        ),
    ),
  );
const activate = (control = button()) => fireEvent(control, 'accessibilityTap');

it('S1 S2 S3 S4 S5 S6 S14 uses generated omitted defaults and exposes focus, hint and activation', async () => {
  const action = jest.fn();
  const view = await renderThemed(
    <KiButton onClick={action} accessibilityHint="Apply the edits">
      {name}
    </KiButton>,
  );
  expect(button().props.accessibilityHint).toBe('Apply the edits');
  expect(button()).toBeEnabled();
  expect(styles(button()).minHeight).toBe(44);
  await fireEvent.press(button());
  expect(action).toHaveBeenCalledTimes(1);
  await fireEvent(button(), 'focus');
  expect(painted().outlineWidth).toBeGreaterThan(0);
  await activate();
  expect(action).toHaveBeenCalledTimes(2);
  await view.rerender(
    themed(
      <KiButton disabled onClick={action}>
        {name}
      </KiButton>,
    ),
  );
  expect(button()).toBeDisabled();
  await fireEvent.press(button());
  await activate();
  expect(action).toHaveBeenCalledTimes(2);
});

it('S4 Android routes a standard non-pointer click through the guarded press handler', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const action = jest.fn();
  const view = await renderThemed(<KiButton onClick={action}>{name}</KiButton>);
  await fireEvent(button(), 'click', { nativeEvent: {} });
  expect(action).toHaveBeenCalledTimes(1);
  await view.rerender(
    themed(
      <KiButton loading onClick={action}>
        {name}
      </KiButton>,
    ),
  );
  await fireEvent(button(), 'click', { nativeEvent: {} });
  await view.rerender(
    themed(
      <KiButton disabled onClick={action}>
        {name}
      </KiButton>,
    ),
  );
  await fireEvent(button(), 'click', { nativeEvent: {} });
  expect(action).toHaveBeenCalledTimes(1);
});

it('S9 S10 S11 S16 S17 applies the chosen palette, has compatible enum fallbacks and warns on tertiary', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const view = await renderThemed(<KiButton>{name}</KiButton>);
  const baseline = painted().backgroundColor;
  await view.rerender(
    themed(
      <KiButton variant={'invalid' as 'primary'} tone={'invalid' as 'success'}>
        {name}
      </KiButton>,
    ),
  );
  expect(painted().backgroundColor).toBe(baseline);
  await view.rerender(themed(<KiButton variant="tertiary">{name}</KiButton>));
  expect(painted().backgroundColor).toBe(baseline);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('deprecated'));
  await view.rerender(themed(<KiButton>{name}</KiButton>, { theme: material }));
  expect(painted().backgroundColor).not.toBe(baseline);
  const light = painted().backgroundColor;
  await view.rerender(themed(<KiButton>{name}</KiButton>, { theme: material, scheme: 'dark' }));
  expect(painted().backgroundColor).not.toBe(light);
});

it('S19 S31 selected toggle reports one detail and honors selected outline ink', async () => {
  const changed = jest.fn();
  await renderThemed(
    <KiButton variant="outline" toggle onKiChange={changed}>
      {name}
    </KiButton>,
    {
      tokens: { 'ki-button-outline-selected-border': '#a31acc' },
    },
  );
  const control = screen.getByRole('togglebutton', { name });
  expect(state(control).checked).toBe(false);
  await fireEvent.press(control);
  expect(changed).toHaveBeenCalledWith({ selected: true });
  expect(state(screen.getByRole('togglebutton')).checked).toBe(true);
  expect(painted('togglebutton').borderColor).toBe('#a31acc');
});

it('S20 S21 S22 S23 S25 routes relative and fragment links through the host and HTTP(S) through Linking', async () => {
  const route = jest.fn();
  const changed = jest.fn();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const options = { onNavigate: route, tokens: { 'ki-button-primary-neutral-rest-bg': '#223344' } };
  const view = await renderThemed(
    <KiButton variant="primary" href="/start" toggle onKiChange={changed}>
      {name}
    </KiButton>,
    options,
  );
  const link = () => screen.getByRole('link', { name });
  expect(painted('link').backgroundColor).toBe('#223344');
  await fireEvent.press(link());
  expect(route).toHaveBeenLastCalledWith('/start');
  expect(changed).not.toHaveBeenCalled();
  await view.rerender(themed(<KiButton href="#start">{name}</KiButton>, options));
  await fireEvent.press(link());
  expect(route).toHaveBeenLastCalledWith('#start');
  await activate(link());
  expect(route).toHaveBeenLastCalledWith('#start');
  expect(route).toHaveBeenCalledTimes(3);
  await view.rerender(themed(<KiButton href="/start">{name}</KiButton>, options));
  await activate(link());
  expect(route).toHaveBeenCalledTimes(4);
  expect(route).toHaveBeenLastCalledWith('/start');
  await view.rerender(
    themed(<KiButton href="HTTPS://example.test/Start">{name}</KiButton>, options),
  );
  await fireEvent.press(link());
  expect(open).toHaveBeenCalledWith('https://example.test/Start');
  await view.rerender(
    themed(
      <KiButton href="https://example.test" disabled>
        {name}
      </KiButton>,
      options,
    ),
  );
  await fireEvent.press(link());
  expect(open).toHaveBeenCalledTimes(1);
  for (const href of ['//example.test', 'javascript:noop()']) {
    await view.rerender(themed(<KiButton href={href}>{name}</KiButton>, options));
    await fireEvent.press(link());
  }
  expect(open).toHaveBeenCalledTimes(1);
  expect(route).toHaveBeenCalledTimes(4);
});

it('S20 passes allowed internationalized and malformed destinations to the system and handles rejection', async () => {
  const route = jest.fn();
  const action = jest.fn();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined).mockClear();
  const options = { onNavigate: route };
  const idn = 'https://bücher.example/docs';
  const encoded = 'https://b%C3%BCcher.example:443/docs';
  const malformed = 'https://?q=1';
  const view = await renderThemed(<KiButton href={idn}>{name}</KiButton>, options);
  const link = () => screen.getByRole('link', { name });
  await fireEvent.press(link());
  expect(open).toHaveBeenLastCalledWith(idn);
  await view.rerender(themed(<KiButton href={encoded}>{name}</KiButton>, options));
  await fireEvent.press(link());
  expect(open).toHaveBeenLastCalledWith(encoded);

  open.mockRejectedValueOnce(new Error('The system could not open this URL'));
  await view.rerender(
    themed(
      <KiButton href={malformed} onClick={action}>
        {name}
      </KiButton>,
      options,
    ),
  );
  await fireEvent.press(link());
  expect(open).toHaveBeenLastCalledWith(malformed);
  expect(action).toHaveBeenCalledTimes(1);
  // Give Jest a turn to report an unhandled rejection before checking the next press.
  await new Promise<void>((resolve) => setImmediate(resolve));
  await view.rerender(themed(<KiButton href={idn}>{name}</KiButton>, options));
  await fireEvent.press(link());
  expect(open).toHaveBeenCalledTimes(4);
  expect(route).not.toHaveBeenCalled();
});

it('S13 S15 S26 S33 S34 S35 S38 lays out token-sized glyphs, logical alignment and scalable compact text', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const dimension = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...dimension, fontScale: 2 });
  const view = await renderThemed(
    <KiButton size="xs" start={<KiIcon name="x" />}>
      {name}
    </KiButton>,
    {
      density: 'compact',
      tokens: {
        'ki-button-justify-content': 'start',
        'ki-button-inline-size': '100%',
        'ki-button-xs-icon-size': 27,
      },
    },
  );
  expect(styles(button())).toMatchObject({ direction: 'rtl', width: '100%', minHeight: 44 });
  const label = screen.getByText(name);
  expect(styles(label).fontSize).toBeGreaterThanOrEqual(12);
  expect(label.props.allowFontScaling).not.toBe(false);
  expect(label.props.numberOfLines).toBeUndefined();
  expect(styles(label).flexShrink).toBe(1);
  expect(svgHost().props.bbWidth).toBe(27);
  expect(
    button().queryAll((node) => styles(node).justifyContent === 'flex-start').length,
  ).toBeGreaterThan(0);
  await view.rerender(
    themed(<KiButton href="/start">{name}</KiButton>, {
      tokens: { 'ki-button-inline-size': '100%' },
    }),
  );
  expect(styles(screen.getByRole('link')).width).toBe('100%');
});

it('S36 S37 uses active paint and shadow, and applies the disabled tone palette', async () => {
  const palette = {
    'ki-button-primary-danger-rest-bg': '#441122',
    'ki-button-primary-active-overlay': '#112233',
    'ki-button-primary-danger-active-bg': '#123456',
    'ki-button-primary-danger-active-fg': '#fedcba',
    'ki-button-primary-danger-active-border': '#556677',
    'ki-button-primary-active-shadow': [
      { offsetX: 2, offsetY: 3, blurRadius: 4, spreadDistance: 0, color: '#000000', inset: false },
    ],
    'ki-button-primary-danger-disabled-bg': '#334455',
  };
  const view = await renderThemed(
    <KiButton variant="primary" tone="danger">
      {name}
    </KiButton>,
    { tokens: palette },
  );
  await fireEvent(button(), 'pressIn');
  expect(painted()).toMatchObject({
    backgroundColor: '#123456',
    borderColor: '#556677',
    boxShadow: [expect.objectContaining({ offsetX: 2, offsetY: 3 })],
  });
  expect(styles(screen.getByText(name)).color).toBe('#fedcba');
  expect(
    button().queryAll((node) => styles(node).backgroundColor === '#112233').length,
  ).toBeGreaterThan(0);
  await view.rerender(
    themed(
      <KiButton variant="primary" tone="danger" disabled>
        {name}
      </KiButton>,
      { tokens: palette },
    ),
  );
  expect(painted().backgroundColor).toBe('#334455');
});

it.each([24, 27])('S36 retains Material 3 control depth on Android API %i', async (api) => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(api);
  const view = await renderThemed(<KiButton variant="primary">{name}</KiButton>, {
    theme: material,
  });
  expect(painted().elevation).toBeGreaterThan(0);
  expect(painted().boxShadow).toBeUndefined();
  await fireEvent(button(), 'pressIn');
  expect(painted().elevation).toBeGreaterThan(0);
  await view.rerender(themed(<KiButton variant="outline">{name}</KiButton>, { theme: material }));
  expect(painted().elevation).toBeUndefined();
});

it.each(['transparent', '#62440000', 'rgba(0, 0, 0, 0)'])(
  'S36 skips the %s shadow layer when deriving Android elevation',
  async (color) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
    const transparent = {
      offsetX: 0,
      offsetY: 3,
      blurRadius: 6,
      spreadDistance: 0,
      color,
      inset: false,
    };
    await renderThemed(<KiButton variant="primary">{name}</KiButton>, {
      theme: material,
      tokens: {
        'ki-button-primary-rest-shadow': [
          transparent,
          { ...transparent, color: '#000000', blurRadius: 16, inset: true },
        ],
        'ki-button-primary-active-shadow': [
          transparent,
          { ...transparent, color: '#00000080', offsetY: -4, blurRadius: 2 },
        ],
      },
    });
    expect(painted().elevation).toBeUndefined();
    await fireEvent(button(), 'pressIn');
    expect(painted().elevation).toBe(4);
  },
);

it.each([
  { offsetX: 4, offsetY: 0, blurRadius: 0, spreadDistance: 0, expected: 4 },
  { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 5, expected: 5 },
  { offsetX: -8, offsetY: 2, blurRadius: 3, spreadDistance: -2, expected: 8 },
])(
  'S36 derives elevation $expected from visible horizontal offset and spread',
  async ({ expected, ...shape }) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
    await renderThemed(<KiButton variant="primary">{name}</KiButton>, {
      theme: material,
      tokens: { 'ki-button-primary-rest-shadow': [{ ...shape, color: '#000000', inset: false }] },
    });
    expect(painted().elevation).toBe(expected);
    expect(painted().boxShadow).toBeUndefined();
  },
);

it('S36 keeps the Material 3 box shadow from Android API 28', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(28);
  await renderThemed(<KiButton variant="primary">{name}</KiButton>, { theme: material });
  expect(painted().boxShadow).toEqual(expect.arrayContaining([expect.any(Object)]));
  expect(painted().elevation).toBeUndefined();
});

it.each(['android', 'ios'] as const)(
  'S20 S22 keeps a destination-only link when expanded is supplied on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const route = jest.fn();
    const click = jest.fn();
    await renderThemed(
      <KiButton href="/reports" expanded="false" onClick={click}>
        Reports
      </KiButton>,
      {
        onNavigate: route,
      },
    );
    const link = screen.getByRole('link', { name: 'Reports' });
    expect(state(link).expanded).toBeUndefined();
    expect(link.props.accessibilityActions ?? []).toEqual([]);
    await fireEvent(link, 'accessibilityAction', { nativeEvent: { actionName: 'kimen-expand' } });
    expect(route).not.toHaveBeenCalled();
    await fireEvent.press(link);
    expect(route).toHaveBeenCalledTimes(1);
    expect(route).toHaveBeenCalledWith('/reports');
    expect(click).toHaveBeenCalledTimes(1);
  },
);

it('S19 S39 S40 proposes a controlled selection through either disclosure or press', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const activate = jest.fn();
  const change = jest.fn();
  const click = jest.fn();
  const render = (loading = false) => (
    <KiButton
      toggle
      controlled
      expanded="false"
      loading={loading}
      onKiActivate={activate}
      onKiChange={change}
      onClick={click}
    >
      Filters
    </KiButton>
  );
  const view = await renderThemed(render());
  const control = () => screen.getByRole('togglebutton', { name: 'Filters' });
  const expand = { nativeEvent: { actionName: 'kimen-expand' } };
  await fireEvent(control(), 'accessibilityAction', expand);
  await fireEvent.press(control());
  expect(activate.mock.calls).toEqual([
    [{ current: false, proposed: true }],
    [{ current: false, proposed: true }],
  ]);
  expect(state(control()).checked).toBe(false);
  expect(click).toHaveBeenCalledTimes(2);
  expect(change).not.toHaveBeenCalled();

  await view.rerender(themed(render(true)));
  await fireEvent(control(), 'accessibilityAction', expand);
  expect(activate).toHaveBeenCalledTimes(2);
  expect(click).toHaveBeenCalledTimes(2);
});

it('S39 leaves a controlled toggle unselected until the host accepts a retry', async () => {
  const activateToggle = jest.fn();
  const change = jest.fn();
  const click = jest.fn();
  const example = (selected: boolean) => (
    <KiButton
      toggle
      controlled
      selected={selected}
      onKiActivate={activateToggle}
      onKiChange={change}
      onClick={click}
    >
      {name}
    </KiButton>
  );
  const view = await renderThemed(example(false));
  const toggle = () => screen.getByRole('togglebutton', { name });

  await fireEvent.press(toggle());
  expect(state(toggle()).checked).toBe(false);
  await view.rerender(themed(example(false)));
  await activate(toggle());
  expect(state(toggle()).checked).toBe(false);

  await view.rerender(themed(example(true)));
  expect(state(toggle()).checked).toBe(true);
  expect(activateToggle.mock.calls).toEqual([
    [{ current: false, proposed: true }],
    [{ current: false, proposed: true }],
  ]);
  expect(change).not.toHaveBeenCalled();
  expect(click).toHaveBeenCalledTimes(2);
});

it('S40 retains disclosure actions and the native name of composed content', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const click = jest.fn();
  function Filename() {
    return <Text>budget.csv</Text>;
  }
  const render = (expanded: 'true' | 'false') => (
    <KiButton expanded={expanded} onClick={click}>
      Preview <Filename />
    </KiButton>
  );
  const view = await renderThemed(render('false'));
  const anchor = screen.getByRole('button', { name: 'Preview budget.csv' });
  expect(anchor.props.accessibilityActions).toEqual([{ name: 'kimen-expand', label: 'Expand' }]);
  await fireEvent(anchor, 'accessibilityAction', { nativeEvent: { actionName: 'kimen-expand' } });
  expect(click).toHaveBeenCalledTimes(1);

  await view.rerender(
    themed(render('true'), { disclosureLabels: { expand: 'Abrir', collapse: 'Cerrar' } }),
  );
  expect(screen.getByRole('button', { name: 'Preview budget.csv' })).toBe(anchor);
  expect(anchor.props.accessibilityActions).toEqual([{ name: 'kimen-collapse', label: 'Cerrar' }]);
  await fireEvent(anchor, 'accessibilityAction', { nativeEvent: { actionName: 'kimen-collapse' } });
  expect(click).toHaveBeenCalledTimes(2);

  await view.rerender(themed(<KiButton expanded="false">Details</KiButton>));
  expect(screen.getByRole('button', { name: 'Details' }).props.accessibilityActions).toHaveLength(
    1,
  );
});

it('keeps the rest paint on hover with a token group published before hover tokens', async () => {
  enablePressabilityPointerHover();
  const legacyButton = {
    ...buttonTokens,
    select(options: NativeThemeOptions) {
      const result = { ...buttonTokens.select(options) };
      for (const key of Object.keys(result)) {
        if (key.includes('-hover-')) Reflect.deleteProperty(result, key);
      }
      return result;
    },
  };
  await renderThemed(<KiButton variant="quaternary">{name}</KiButton>, {
    groups: [legacyButton, spinnerTokens],
  });
  const control = button();
  const restingPaint = controlPaint(control);
  await dispatchPointer(control, 'pointerEnter', 'mouse');
  expect(controlPaint(control)).toEqual(restingPaint);
});

it('recomputes quaternary hover paint on the same host after variant changes', async () => {
  enablePressabilityPointerHover();
  const render = (variant: 'primary' | 'quaternary') => (
    <KiButton variant={variant}>{name}</KiButton>
  );
  const view = await renderThemed(render('quaternary'));
  const anchor = button();
  const rest = painted().backgroundColor;
  await dispatchPointer(anchor, 'pointerEnter', 'mouse');
  const hover = painted().backgroundColor;
  expect(hover).not.toBe(rest);

  await view.rerender(themed(render('primary')));
  await dispatchPointer(anchor, 'pointerLeave', 'mouse');
  await view.rerender(themed(render('quaternary')));
  expect(button()).toBe(anchor);
  expect(painted().backgroundColor).toBe(rest);

  await view.rerender(themed(render('primary')));
  await dispatchPointer(anchor, 'pointerEnter', 'pen');
  await view.rerender(themed(render('quaternary')));
  expect(button()).toBe(anchor);
  expect(painted().backgroundColor).toBe(hover);
});

it('S7 submits the named button value through KiForm', async () => {
  const form = await renderAuthoredForm(
    <KiButton type="submit" name="intent" value="send">
      Send
    </KiButton>,
    [actionButton, actionSpinner],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
  expect(form.submitted).toHaveBeenCalledWith({ values: { intent: 'send' } });
});

it('S12 resets an edited field through an authored reset button', async () => {
  const form = await renderAuthoredForm(
    <>
      <KiInput name="note" defaultValue="Initial" label="Note" />
      <KiButton type="reset">Restore</KiButton>
    </>,
    [actionButton, actionSpinner, inputTokens],
  );
  await fireEvent.changeText(screen.getByLabelText('Note'), 'Edited');
  await fireEvent.press(screen.getByRole('button', { name: 'Restore' }));
  expect(await form.entries()).toEqual([['note', 'Initial']]);
  expect(form.submitted).not.toHaveBeenCalled();
});

it('S27 S28 S29 S30 S32 paints enabled hover, leaves selection fixed, and honors outline and toggle tokens', async () => {
  const sample = (
    variant: 'outline' | 'primary' | 'secondary' | 'tertiary' | 'quaternary' | 'ghost',
    toggle = false,
    selected = false,
  ) => (
    <KiButton variant={variant} toggle={toggle} selected={selected}>
      {name}
    </KiButton>
  );
  const settings = {
    tokens: {
      'ki-button-outline-hover-bg': '#223344',
      'ki-button-outline-hover-fg': '#334455',
      'ki-button-outline-hover-border': '#445566',
      'ki-button-toggle-unselected-hover-overlay': '#556677',
    },
  };
  const view = await renderThemed(sample('outline'), settings);
  const rest = painted();
  await fireEvent(button(), 'pointerEnterCapture', { nativeEvent: { pointerType: 'touch' } });
  expect(painted()).toEqual(rest);
  await fireEvent(button(), 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(painted()).toMatchObject({ backgroundColor: '#223344', borderColor: '#445566' });
  expect(styles(screen.getByText(name)).color).toBe('#334455');
  await fireEvent(button(), 'pressIn');
  expect(painted().borderColor).toBe(rest.borderColor);
  await fireEvent(button(), 'pressOut');
  await fireEvent(button(), 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(painted()).toEqual(rest);
  for (const variant of [
    'primary',
    'secondary',
    'tertiary',
    'quaternary',
    'ghost',
    'outline',
  ] as const) {
    await view.rerender(themed(sample(variant, true), settings));
    const control = screen.getByRole('togglebutton');
    await fireEvent(control, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
    expect(
      control.queryAll(
        (child) =>
          styles(child).backgroundColor === (variant === 'outline' ? '#223344' : '#556677'),
      ).length,
    ).toBeGreaterThan(0);
    await fireEvent(control, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
    await view.rerender(themed(sample(variant, true, true), settings));
    const selectedPaint = painted('togglebutton');
    await fireEvent(control, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
    expect(painted('togglebutton')).toEqual(selectedPaint);
    expect(control.queryAll((child) => styles(child).backgroundColor === '#556677')).toHaveLength(
      0,
    );
    await fireEvent(control, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  }
});

it('S8 S24 runs a regular action and a destination link without submitting their form', async () => {
  const action = jest.fn();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined).mockClear();
  const { form, onKiSubmit } = await renderPassiveForm(
    <>
      <AuthoredField name="invite" value="draft" />
      <KiButton onClick={action}>Preview</KiButton>
      <KiButton href="https://example.com/start">Get started</KiButton>
    </>,
    'ki-button',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Preview' }));
  expect(action).toHaveBeenCalledTimes(1);
  expect(onKiSubmit).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('link', { name: 'Get started' }));
  expect(open.mock.calls).toEqual([['https://example.com/start']]);
  expect(onKiSubmit).not.toHaveBeenCalled();
  expect(await form.getFormData()).toEqual([['invite', 'draft']]);
});

it('S3 adds a focus glow alongside the face shadow and clears it on blur', async () => {
  const view = await renderThemed(<KiButton variant="primary">{name}</KiButton>);
  const rest = (painted().boxShadow as readonly unknown[] | undefined) ?? [];
  await fireEvent(button(), 'focus');
  expect(painted().boxShadow).toEqual(
    expect.arrayContaining([...rest, expect.objectContaining({ spreadDistance: 3 })]),
  );
  expect(painted().boxShadow).not.toEqual(rest);
  await fireEvent(button(), 'blur');
  expect(painted().boxShadow ?? []).toEqual(rest);
  await view.rerender(themed(<KiButton disabled>{name}</KiButton>));
  expect(painted().outlineWidth).toBeUndefined();
});

it.each(themeProfiles.filter((profile) => profile.increasedContrast))(
  'S9 S10 S28 S36 gives secondary controls a 4.5:1 boundary in $name $scheme increased contrast',
  async ({ name: themeName, scheme }) => {
    const selector = themeSelector(themeName);
    const base = selector({ scheme, increasedContrast: true });
    const options = {
      scheme,
      theme: (settings) => selector({ ...settings, increasedContrast: true }),
      groups: themeGroups(themeName, 'ki-button'),
    } satisfies Parameters<typeof themed>[1];
    const view = await renderThemed(<KiButton>{name}</KiButton>, options);
    const surface = base.tokens['ki-surface-s0'];
    const assertBoundary = () => {
      const { borderColor, backgroundColor } = painted();
      for (const backing of [
        surface,
        base.tokens['ki-surface-s1'],
        base.tokens['ki-surface-s2'],
        String(backgroundColor),
      ]) {
        expect(formContrast(String(borderColor), backing, surface)).toBeGreaterThanOrEqual(4.5);
      }
    };
    for (const tone of ['neutral', 'danger', 'success'] as const) {
      await view.rerender(
        themed(
          <KiButton variant="secondary" tone={tone}>
            {name}
          </KiButton>,
          options,
        ),
      );
      assertBoundary();
      await fireEvent(button(), 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
      assertBoundary();
      await fireEvent(button(), 'pressIn');
      assertBoundary();
      await fireEvent(button(), 'pressOut');
      await fireEvent(button(), 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
    }
  },
);
