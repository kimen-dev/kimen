// @native:ki-button
// @native:ki-icon-button
// @spec:046-button-loading
import { tokens as iconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as actionButton } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as actionSpinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { KiForm } from '@kimen/react-native/ki-form';
import { KiInput } from '@kimen/react-native/ki-input';
import { tokens as formTokens } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as inputTokens } from '@kimen/react-native/theme/onmars/ki-input';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, I18nManager, Platform } from 'react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import {
  announce,
  renderThemed,
  styles,
  themed,
  hosts,
  paint,
  svgHost,
  first,
  state,
} from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const label = 'Save changes';
const button = () => screen.getByRole('button', { name: label });
const svg = () => svgHost();
const compareGeometry = (node: ReturnType<typeof button>) => {
  const { minWidth, minHeight, width, direction } = styles(node);
  return { minWidth, minHeight, width, direction };
};

it.each([
  { os: 'android', kind: 'KiButton', unavailableWhileLoading: false },
  { os: 'android', kind: 'KiIconButton', unavailableWhileLoading: false },
  { os: 'ios', kind: 'KiButton', unavailableWhileLoading: true },
  { os: 'ios', kind: 'KiIconButton', unavailableWhileLoading: true },
] as const)(
  'S6 S7 S8 S11 S12 on $os, $kind reports loading unavailability as $unavailableWhileLoading and retains focus',
  async ({ os, kind, unavailableWhileLoading }) => {
    jest.replaceProperty(Platform, 'OS', os);
    const spoken =
      os === 'ios'
        ? announce()
        : jest
            .spyOn(AccessibilityInfo, 'announceForAccessibility')
            .mockImplementation(() => undefined);
    spoken.mockClear();
    const action = jest.fn();
    const make = (loading: boolean) =>
      kind === 'KiButton' ? (
        <KiButton loading={loading} onClick={action}>
          {label}
        </KiButton>
      ) : (
        <KiIconButton label={label} loading={loading} onClick={action} expanded />
      );
    const view = await renderThemed(make(false));
    const control = button();
    await fireEvent(control, 'focus');
    const outline = () =>
      button()
        .queryAll((node) => Number(styles(node).outlineWidth) > 0)
        .map(styles);
    const focused = outline();
    expect(focused).toHaveLength(1);

    for (const loading of [true, false]) {
      await view.rerender(themed(make(loading)));
      expect(button()).toBe(control);
      expect(control.props).toMatchObject({
        focusable: true,
        accessibilityRespondsToUserInteraction: true,
        accessibilityState: { disabled: loading && unavailableWhileLoading, busy: loading },
      });
      const discloses = kind === 'KiIconButton';
      expect(state(control).expanded).toBe(os === 'ios' && discloses ? true : undefined);
      if (os === 'android') {
        expect(control.props.accessibilityActions).toEqual(
          discloses && !loading ? [{ name: 'kimen-collapse', label: `Collapse ${label}` }] : [],
        );
      }
      expect(outline()).toEqual(focused);
      await fireEvent.press(control);
      await fireEvent(control, 'click', { nativeEvent: {} });
      await fireEvent(control, 'accessibilityTap');
      expect(action).toHaveBeenCalledTimes(loading ? 0 : 3);
    }
    expect(spoken.mock.calls).toEqual(
      os === 'ios' ? [['Loading', { queue: true }]] : [['Loading']],
    );
  },
);

it('S1 S2 S6 S7 S8 S11 S12 S13 S14 S18 both buttons retain geometry, block activation, announce once and retain focus affordances', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = announce();
  const action = jest.fn();
  const timing = jest.spyOn(Animated, 'timing');
  const view = await renderThemed(<KiButton onClick={action}>{label}</KiButton>);
  for (const kind of ['text', 'icon'] as const) {
    const make = (loading = false, loadingLabel?: string) =>
      kind === 'text' ? (
        <KiButton loading={loading} onClick={action} {...(loadingLabel ? { loadingLabel } : {})}>
          {label}
        </KiButton>
      ) : (
        <KiIconButton
          loading={loading}
          onClick={action}
          label={label}
          {...(loadingLabel ? { loadingLabel } : {})}
        >
          <KiIcon name="x" />
        </KiIconButton>
      );
    await view.rerender(themed(make()));
    const geometry = compareGeometry(button());
    const focusedControl = button();
    await fireEvent(focusedControl, 'focus');
    const getOutline = () => button().queryAll((node) => Number(styles(node).outlineWidth) > 0);
    expect(getOutline().length).toBeGreaterThan(0);
    const announcements = spoken.mock.calls.length;
    await view.rerender(themed(make(true)));
    expect(compareGeometry(button())).toEqual(geometry);
    expect(button()).toBe(focusedControl);
    expect(button()).toBeDisabled();
    expect(state(button()).busy).toBe(true);
    expect(button().queryAll((node) => styles(node).opacity === 0)).toHaveLength(1);
    expect(
      button().queryAll((node) => {
        const style = styles(node);
        return (
          style.position === 'absolute' &&
          style.alignItems === 'center' &&
          style.justifyContent === 'center' &&
          node.queryAll((child) => child.type === 'RNSVGCircle').length === 2
        );
      }),
    ).toHaveLength(1);
    expect(button().props.focusable).toBe(true);
    expect(getOutline()).toHaveLength(1);
    expect(first(hosts('RNSVGCircle')).props.r).toBeGreaterThan(0);
    await fireEvent.press(button());
    await fireEvent(button(), 'accessibilityTap');
    await fireEvent(button(), 'click', { nativeEvent: {} });
    expect(action).not.toHaveBeenCalled();
    expect(spoken).toHaveBeenCalledTimes(announcements + 1);
    expect(spoken).toHaveBeenLastCalledWith('Loading', { queue: true });
    expect(timing).toHaveBeenCalled();
    const tokens = { 'ki-button-md-spinner-size': 32, 'ki-icon-button-md-spinner-size': 32 };
    await view.rerender(themed(make(true), { tokens }));
    expect(hosts('RNSVGSvgView').some((node) => Number(node.props.bbWidth) === 32)).toBe(true);
    expect(spoken).toHaveBeenCalledTimes(announcements + 1);
    await view.rerender(themed(make(false)));
    await view.rerender(themed(make(true, 'Guardando')));
    expect(spoken).toHaveBeenLastCalledWith('Guardando', { queue: true });
  }
});

it('S2 renders the loading-ring diameter for every button size', async () => {
  const cases = [
    ['xs', 14, 16],
    ['sm', 16, 18],
    ['md', 18, 20],
    ['lg', 20, 24],
    ['xl', 24, 28],
  ] as const;
  const screenForSize = (size: (typeof cases)[number][0]) => (
    <>
      <KiButton size={size} loading>
        {label}
      </KiButton>
      <KiIconButton size={size} label="Refresh" loading />
    </>
  );
  const view = await renderThemed(screenForSize('xs'));
  for (const [size, text, icon] of cases) {
    await view.rerender(themed(screenForSize(size)));
    const diameters = hosts('RNSVGSvgView').map((node) => [
      node.props.bbWidth,
      node.props.bbHeight,
    ]);
    expect(diameters).toEqual([
      [text, text],
      [icon, icon],
    ]);
  }
});

it('S3 keeps the painted surface and label dimensions in either compact or RTL independently', async () => {
  const view = await renderThemed(<KiButton>{label}</KiButton>);
  for (const [direction, density] of [
    ['ltr', 'compact'],
    ['rtl', 'default'],
  ] as const) {
    const rtl = jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    await view.rerender(themed(<KiButton>{label}</KiButton>, { density }));
    const layout = () => {
      const surface = first(
        button().queryAll((node) => typeof styles(node).borderWidth === 'number'),
      );
      const { minHeight, width } = styles(surface);
      const { fontSize, lineHeight } = styles(screen.getByText(label));
      return { minHeight, width, fontSize, lineHeight };
    };
    const rest = layout();
    expect(styles(button()).direction).toBe(direction);
    expect(rest.minHeight).toEqual(expect.any(Number));
    await view.rerender(themed(<KiButton loading>{label}</KiButton>, { density }));
    expect(layout()).toEqual(rest);
    rtl.restore();
  }
});

it('S3 S4 S5 retains RTL compact layout, restores the action and honors disabled precedence', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const spoken = announce();
  const action = jest.fn();
  const context = { density: 'compact' as const };
  const view = await renderThemed(<KiButton onClick={action}>{label}</KiButton>, context);
  const geometry = compareGeometry(button());
  expect(geometry.direction).toBe('rtl');
  await view.rerender(
    themed(
      <KiButton loading onClick={action}>
        {label}
      </KiButton>,
      context,
    ),
  );
  expect(compareGeometry(button())).toEqual(geometry);
  expect(svg()).toBeTruthy();
  await view.rerender(themed(<KiButton onClick={action}>{label}</KiButton>, context));
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  await fireEvent.press(button());
  expect(action).toHaveBeenCalledTimes(1);
  const announcements = spoken.mock.calls.length;
  await view.rerender(
    themed(
      <KiButton disabled loading onClick={action}>
        {label}
      </KiButton>,
      context,
    ),
  );
  expect(button().props.focusable).toBe(false);
  expect(button()).toBeDisabled();
  expect(state(button()).busy).toBe(false);
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  expect(spoken).toHaveBeenCalledTimes(announcements);
});

it('S15 S17 draws a stationary ring in the foreground ink with reduced motion', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const theme = (options?: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...options, reducedMotion: true });
  const view = await renderThemed(
    <KiButton variant="primary" loading>
      {label}
    </KiButton>,
    {
      theme,
      tokens: { 'ki-button-primary-neutral-rest-fg': '#7a1fa2' },
    },
  );
  const circles = hosts('RNSVGCircle');
  expect(paint(circles[1]?.props.stroke)).toBe(paint('#7a1fa2'));
  await view.rerender(themed(<KiIconButton label={label} loading />, { theme }));
  expect(svg()).toBeTruthy();
  expect(timing).not.toHaveBeenCalled();
});

function rgba(brush: unknown): readonly [number, number, number, number] {
  const packed = Number(paint(brush)) >>> 0;
  return [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255, (packed >>> 24) / 255];
}

function luminance(color: ReturnType<typeof rgba>, backdrop: ReturnType<typeof rgba>): number {
  const weights = [0.2126, 0.7152, 0.0722];
  return weights.reduce((sum, weight, channel) => {
    const value =
      ((color[channel] ?? 0) * color[3] + (backdrop[channel] ?? 0) * (1 - color[3])) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return sum + weight * linear;
  }, 0);
}

const buttonThemes = nativeThemeNames.flatMap((name) =>
  (['light', 'dark'] as const).map((scheme) => ({ name, scheme })),
);

it.each(buttonThemes)(
  'S16 every variant tone and size keeps its target and a 3:1 indicator in $name $scheme',
  async ({ name, scheme }) => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const variants = [
      'primary',
      'secondary',
      'tertiary',
      'quaternary',
      'ghost',
      'outline',
    ] as const;
    const tones = ['neutral', 'success', 'danger'] as const;
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const controls = (loading: boolean) => (
      <>
        {variants.flatMap((variant) =>
          tones.flatMap((tone) =>
            sizes.flatMap((size) => {
              const key = `${variant} ${tone} ${size}`;
              return [
                <KiButton key={key} variant={variant} tone={tone} size={size} loading={loading}>
                  {key}
                </KiButton>,
                <KiIconButton
                  key={`${key} icon`}
                  label={`${key} icon`}
                  variant={variant}
                  tone={tone}
                  size={size}
                  loading={loading}
                />,
              ];
            }),
          ),
        )}
      </>
    );
    const theme = themeSelector(name);
    const groups = themeGroups(name, 'ki-button', 'ki-icon-button', 'ki-spinner', 'ki-icon');
    const quiet = (options?: Parameters<typeof selectNativeTheme>[0]) =>
      theme({ ...options, reducedMotion: true });
    const options = { theme, groups, scheme };
    const view = await renderThemed(controls(false), options);
    const rest = screen.getAllByRole('button').map(compareGeometry);
    await view.rerender(
      themed(controls(true), {
        ...options,
        theme: quiet,
      }),
    );
    const actions = screen.getAllByRole('button');
    expect(actions.map(compareGeometry)).toEqual(rest);
    const page = rgba(theme({ scheme }).tokens['ki-surface-base']);
    for (const subject of actions) {
      expect(state(subject).busy).toBe(true);
      const [surface] = subject.queryAll(
        (node) => typeof styles(node).backgroundColor === 'string',
      );
      const base = rgba(
        styles(first([surface].filter((node) => node !== undefined))).backgroundColor,
      );
      const [, indicator] = subject.queryAll((node) => node.type === 'RNSVGCircle');
      const on = rgba(indicator?.props.stroke);
      const background = luminance(base, page);
      const foreground = luminance(on, base[3] === 0 ? page : base);
      expect(
        (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05),
      ).toBeGreaterThanOrEqual(3);
    }
    await view.unmount();
  },
);

it.each(['button', 'icon button'] as const)(
  'S9 S10 blocks the loading %s form actions and restores them on recovery',
  async (kind) => {
    const submitted = jest.fn();
    const submit = { type: 'submit' } as const;
    const reset = { type: 'reset' } as const;
    const action = (label: string, type: typeof submit | typeof reset, loading: boolean) =>
      kind === 'button' ? (
        <KiButton {...type} loading={loading}>
          {label}
        </KiButton>
      ) : (
        <KiIconButton {...type} label={label} loading={loading} />
      );
    const form = (loading: boolean) => (
      <KiForm
        onKiSubmit={submitted}
        actions={
          <>
            {action('Send', submit, loading)}
            {action('Restore', reset, loading)}
          </>
        }
      >
        <KiInput {...{ name: 'note', defaultValue: 'Initial' }} label="Note" />
      </KiForm>
    );
    const groups = [formTokens, inputTokens, actionButton, actionSpinner, iconButtonTokens];
    const view = await renderThemed(form(true), { groups });
    await fireEvent.changeText(screen.getByLabelText('Note'), 'Edited');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    await fireEvent(screen.getByRole('button', { name: 'Restore' }), 'accessibilityTap');
    expect(submitted).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Note').props.value).toBe('Edited');
    await view.rerender(themed(form(false), { groups }));
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(submitted).toHaveBeenCalledWith({ values: { note: 'Edited' } });
    await fireEvent(screen.getByRole('button', { name: 'Restore' }), 'accessibilityTap');
    expect(screen.getByLabelText('Note').props.value).toBe('Initial');
  },
);

it.each(buttonThemes)(
  'S19 paints both loading rings with their control ink in increased contrast for $name $scheme',
  async ({ name, scheme }) => {
    const selector = themeSelector(name);
    const groups = themeGroups(name, 'ki-button', 'ki-icon-button', 'ki-spinner', 'ki-icon');
    const theme = () => selector({ scheme, increasedContrast: true, reducedMotion: true });
    const button = first(groups.filter((group) => group.component === 'ki-button'));
    const ink = button.select({ scheme, increasedContrast: true })[
      'ki-button-primary-neutral-rest-fg'
    ];
    await renderThemed(
      <>
        <KiButton variant="primary" loading>
          Save
        </KiButton>
        <KiIconButton variant="primary" label="Save file" loading />
      </>,
      { theme, groups, scheme },
    );
    for (const control of screen.getAllByRole('button')) {
      const [, ring] = control.queryAll(({ type }) => type === 'RNSVGCircle');
      expect(paint(ring?.props.stroke)).toBe(paint(ink));
    }
  },
);
