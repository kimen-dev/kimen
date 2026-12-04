// @native:ki-calendar
// @spec:234-ki-calendar
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, processColor, View } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { first, hosts, state, styles } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

// Reuse Catalog's pinned property-test library in the workspace.
const catalogTestTools = createRequire(resolve(__dirname, '../../catalog/package.json'));

interface Arbitrary<Value> {
  map<Output>(transform: (value: Value) => Output): Arbitrary<Output>;
}

interface PropertyTools {
  integer(bounds: { min: number; max: number }): Arbitrary<number>;
  constant(value: number): Arbitrary<number>;
  oneof(...values: Arbitrary<number>[]): Arbitrary<number>;
  tuple(...values: Arbitrary<number>[]): Arbitrary<number[]>;
  record<Fields>(fields: { [Key in keyof Fields]: Arbitrary<Fields[Key]> }): Arbitrary<Fields>;
  asyncProperty<Value>(value: Arbitrary<Value>, check: (value: Value) => Promise<void>): object;
  assert(property: object, settings: { numRuns: number; seed: number }): Promise<void>;
}

const fc = catalogTestTools('fast-check') as PropertyTools;

it('S5 distinguishes today from the selected date and keeps its underline when selected', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
  try {
    await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [calendar], {
      scheme: 'light',
    });
    const today = () => screen.getByRole('button', { name: 'November 19, 2026, Today' });
    const selected = screen.getByRole('button', { name: 'November 18, 2026' });
    expect(state(today()).selected).toBe(false);
    expect(state(selected).selected).toBe(true);
    expect(styles(today()).backgroundColor).not.toBe(styles(selected).backgroundColor);
    expect(styles(screen.getByText('19')).textDecorationLine).toBe('underline');
    await fireEvent.press(today());
    expect(state(today()).selected).toBe(true);
    expect(styles(screen.getByText('19')).textDecorationLine).toBe('underline');
  } finally {
    jest.useRealTimers();
  }
});

function paintColor(color: unknown) {
  if (typeof color !== 'string') throw new TypeError('Expected a rendered color');
  const packed = processColor(color);
  if (typeof packed !== 'number') throw new Error(`Unsupported test color ${color}`);
  return {
    rgb: [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255],
    opacity: (packed >>> 24) / 255,
  };
}

function painted(color: unknown, backdrop: number[]) {
  const { rgb, opacity } = paintColor(color);
  return rgb.map((channel, index) => channel * opacity + (backdrop[index] ?? 0) * (1 - opacity));
}

function contrast(ink: unknown, background: number[]) {
  const luminance = (rgb: number[]) =>
    rgb.reduce((sum, channel, index) => {
      const value = channel / 255;
      return (
        sum +
        ([0.2126, 0.7152, 0.0722][index] ?? 0) *
          (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  const a = luminance(painted(ink, background));
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const appearances = nativeThemeNames.flatMap((name) =>
  (['light', 'dark'] as const).map(
    (scheme) =>
      [
        `${name} ${scheme}`,
        themeSelector(name),
        first(themeGroups(name, 'ki-calendar')),
        scheme,
      ] as const,
  ),
);

it.each(appearances)(
  'S5 keeps selected-day text and event labels readable in %s',
  async (_name, theme, group, scheme) => {
    jest.useFakeTimers({ now: new Date(2026, 10, 18, 12) });
    try {
      const date = '2026-11-18';
      const events = ['First', 'Second', 'Third'].map((title) => ({
        id: title,
        start: date,
        title,
      }));
      await renderData(<KiCalendar date={date} locale="en-US" events={events} />, [group], {
        theme,
        scheme,
      });
      const day = () => screen.getByRole('button', { name: 'November 18, 2026, Today' });
      const canvas = paintColor(group.select({ scheme })['ki-calendar-bg']).rgb;
      const selected = painted(styles(day()).backgroundColor, canvas);
      expect(contrast(styles(screen.getByText('18')).color, selected)).toBeGreaterThanOrEqual(4.5);
      for (const label of ['First, All day', 'Second, All day', '+1 more']) {
        const button = screen.getByRole('button', { name: label });
        const fill = styles(
          first(button.queryAll((node) => node.type.startsWith('View'))),
        ).backgroundColor;
        expect(
          contrast(styles(screen.getByText(label)).color, painted(fill, canvas)),
        ).toBeGreaterThanOrEqual(4.5);
      }
      await fireEvent(day(), 'responderGrant', {
        nativeEvent: { pageX: 0, pageY: 0 },
        persist: jest.fn(),
      });
      const pressed = painted(styles(day()).backgroundColor, canvas);
      expect(contrast(styles(screen.getByText('18')).color, pressed)).toBeGreaterThanOrEqual(4.5);
    } finally {
      jest.useRealTimers();
    }
  },
);

const profiles = appearances.flatMap(([label, theme, group, scheme]) =>
  [false, true].map(
    (increasedContrast) =>
      [
        `${label} (${increasedContrast ? 'increased contrast' : 'standard contrast'})`,
        theme,
        group,
        scheme,
        increasedContrast,
      ] as const,
  ),
);

const appearanceProfiles = appearances.flatMap(([label, select, group, scheme]) =>
  [
    { mode: 'standard', increasedContrast: false, reducedTransparency: false },
    { mode: 'increased contrast', increasedContrast: true, reducedTransparency: true },
    { mode: 'reduced transparency', increasedContrast: false, reducedTransparency: true },
  ].map(({ mode, ...settings }) => ({
    label: `${label} (${mode})`,
    theme: (input?: Parameters<typeof select>[0]) => select({ ...input, scheme, ...settings }),
    group,
    scheme,
    settings,
  })),
);

it.each(appearanceProfiles)(
  'S5 separates the focused selection from its ring in $label',
  async ({ theme, group, scheme, settings }) => {
    await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [group], { theme, scheme });
    const day = () => screen.getByRole('button', { name: /^November 18, 2026/u });
    const surface = paintColor(group.select({ scheme, ...settings })['ki-calendar-bg']).rgb;
    const unfocused = styles(day());
    const fill = painted(unfocused.backgroundColor, surface);
    const innerBand = () =>
      day().queryAll((node) => {
        const style = styles(node);
        return (
          node.props.pointerEvents === 'none' &&
          style.position === 'absolute' &&
          Number(style.borderWidth) > 0
        );
      })[0];
    const visibleBands = (background: number[]) => {
      const indicator = styles(day());
      const inner = innerBand();
      const innerColor = inner
        ? styles(inner).borderColor
        : (indicator.borderColor ?? indicator.outlineColor);
      return [
        ['inner band / selected fill', contrast(innerColor, background)],
        ['outer band / calendar surface', contrast(indicator.outlineColor, surface)],
      ] as const;
    };

    await fireEvent(day(), 'focus');
    const indicator = styles(day());
    expect(state(day()).selected).toBe(true);
    const tokens = theme().tokens;
    expect(indicator.outlineWidth).toBe(tokens['ki-focus-ring-width']);
    expect(indicator.outlineOffset).toBe(tokens['ki-focus-ring-offset']);
    expect(indicator.margin).toBe(unfocused.margin);
    expect(indicator.minHeight).toBe(unfocused.minHeight);
    expect(indicator.borderWidth).toBe(unfocused.borderWidth);
    const resting = visibleBands(fill);

    await fireEvent(day(), 'responderGrant', {
      nativeEvent: { pageX: 0, pageY: 0 },
      persist: jest.fn(),
    });
    const pressed = painted(styles(day()).backgroundColor, surface);
    const pairs = [...resting, ...visibleBands(pressed)];
    expect(pairs.filter(([, ratio]) => ratio < 3)).toEqual([]);
    expect(innerBand()).toBeDefined();
    await fireEvent(day(), 'blur');
    expect(innerBand()).toBeUndefined();
  },
);

function paintedBackdrop(node: ReturnType<typeof screen.getByRole>) {
  const layers: string[] = [];
  for (let parent = node.parent; parent; parent = parent.parent) {
    const color = styles(parent).backgroundColor;
    if (typeof color === 'string') layers.unshift(color);
  }
  return layers.reduce((canvas, color) => painted(color, canvas), paintColor('#ffffff').rgb);
}

it('S5 keeps navigation and view keyboard focus visible on an overridden backing', async () => {
  await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [calendar], {
    scheme: 'light',
    tokens: {
      'ki-calendar-bg': 'transparent',
      'ki-surface-base': '#bb4e2a',
      'ki-button-focus-ring-color': '#bb4e2a',
    },
  });
  const checks = [];
  for (const name of ['Today', 'Previous period', 'Next period', 'Month', 'Week', 'Day']) {
    const control = () => screen.getByRole('button', { name });
    await fireEvent(control(), 'focus');
    const outlined = first(control().queryAll((node) => styles(node).outlineColor !== undefined));
    checks.push({
      name,
      ratio: contrast(styles(outlined).outlineColor, paintedBackdrop(outlined)),
    });
    await fireEvent(control(), 'blur');
  }
  expect(checks.filter(({ ratio }) => ratio < 3)).toEqual([]);
});

it('S5 keeps both focus bands visible through press with branded neutral inks', async () => {
  const pressLayer = '#77777740';
  await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [calendar], {
    scheme: 'light',
    tokens: {
      'ki-calendar-bg': '#202020',
      'ki-focus-ring-color': '#282828',
      'ki-surface-black': '#191919',
      'ki-surface-white': '#404040',
      'ki-surface-primary-med-em': '#202020',
      'ki-text-primary-on-primary': '#202020',
      'ki-state-layer-pressed': pressLayer,
    },
  });
  const day = () => screen.getByRole('button', { name: /^November 18, 2026/u });
  const surface = paintedBackdrop(day());
  const fill = painted(styles(day()).backgroundColor, surface);
  const bands = (background: number[]) => {
    const inner = first(
      day().queryAll(
        (node) =>
          node.props.pointerEvents === 'none' &&
          styles(node).position === 'absolute' &&
          Number(styles(node).borderWidth) > 0,
      ),
    );
    return {
      outer: contrast(styles(day()).outlineColor, surface),
      inner: contrast(styles(inner).borderColor, background),
    };
  };
  await fireEvent(day(), 'focus');
  const resting = bands(fill);
  await fireEvent(day(), 'responderGrant', {
    nativeEvent: { pageX: 0, pageY: 0 },
    persist: jest.fn(),
  });
  const pressed = bands(painted(styles(day()).backgroundColor, surface));
  const pairs = [
    { band: 'resting outer', ratio: resting.outer },
    { band: 'resting inner', ratio: resting.inner },
    { band: 'pressed outer', ratio: pressed.outer },
    { band: 'pressed inner', ratio: pressed.inner },
  ];
  expect(pairs.filter(({ ratio }) => ratio < 3)).toEqual([]);
});

function eventMarkPaint(event: ReturnType<typeof screen.getByRole>, size: unknown) {
  const surface = paintedBackdrop(event);
  const views = event.queryAll((node) => node.type.startsWith('View'));
  const mark = first(
    views.filter(
      (node) => node.props.accessibilityElementsHidden === true && styles(node).width === size,
    ),
  );
  const colors = [mark, ...mark.queryAll((node) => node !== mark)]
    .map((node) => styles(node).backgroundColor)
    .filter((ink): ink is string => typeof ink === 'string');
  const fill = painted(styles(first(views)).backgroundColor, surface);
  let backdrop = fill;
  const ratios = colors.map((color) => {
    const ratio = contrast(color, backdrop);
    backdrop = painted(color, backdrop);
    return ratio;
  });
  return { colors, ratios, fill, surface };
}

it('S5 scores a pressed event label against the translucent fill painted by the control', async () => {
  const date = '2026-11-18';
  const preferred = '#c9c9c9';
  await renderData(
    <KiCalendar
      date={date}
      view="day"
      locale="en-US"
      events={[{ id: 'release', title: 'Review', start: date }]}
    />,
    [calendar],
    {
      scheme: 'light',
      tokens: {
        'ki-calendar-bg': '#ffffff',
        'ki-button-quaternary-neutral-active-bg': '#080808af',
        'ki-button-quaternary-neutral-active-fg': preferred,
      },
    },
  );
  await fireEvent(screen.getByRole('button', { name: 'Review, All day' }), 'pressIn');
  const label = screen.getByText('Review, All day');
  const backdrop = paintedBackdrop(label);
  expect(contrast(preferred, backdrop)).toBeLessThan(4.5);
  expect(contrast(styles(label).color, backdrop)).toBeGreaterThanOrEqual(4.5);
});

it.each(appearanceProfiles)(
  'S5 keeps the title, event labels and marks legible in $label',
  async ({ theme, group, scheme, settings }) => {
    const date = '2026-11-18';
    const categories = ['D', 'A', 'B', 'Work'] as const;
    const series = [
      'ki-calendar-series-1',
      'ki-calendar-series-2',
      'ki-calendar-series-3',
      'ki-calendar-series-4',
    ] as const;
    const events = categories.map((calendar) => ({
      id: calendar,
      title: 'Review',
      start: date,
      calendar,
    }));
    await renderData(
      <KiCalendar date={date} view="day" locale="en-US" events={events} />,
      [group],
      { theme, scheme },
    );
    const heading = screen.getByRole('header');
    expect(contrast(styles(heading).color, paintedBackdrop(heading))).toBeGreaterThanOrEqual(4.5);
    const tokenValues = group.select({ scheme, ...settings });
    const pairs: [string, number][] = [];
    for (const [index, category] of categories.entries()) {
      const event = () => screen.getByRole('button', { name: `Review, All day, ${category}` });
      const token = first(series.slice(index));

      for (const phase of ['rest', 'pressed']) {
        if (phase === 'pressed') await fireEvent(event(), 'pressIn');
        const { colors, ratios, fill } = eventMarkPaint(
          event(),
          tokenValues['ki-calendar-event-mark-size'],
        );
        expect(colors.at(-1)).toBe(tokenValues[token]);
        const label = screen.getByText(`Review, All day, ${category}`);
        expect(contrast(styles(label).color, fill)).toBeGreaterThanOrEqual(4.5);
        for (const [layer, ratio] of ratios.entries()) {
          const pair = ratios.length === 1 ? 'mark / fill' : `paint layer ${String(layer + 1)}`;
          pairs.push([`${token} at ${phase}: ${pair}`, ratio]);
        }
      }
      await fireEvent(event(), 'pressOut');
    }
    expect(pairs.filter(([, ratio]) => ratio < 3)).toEqual([]);
  },
);

it('S5 separates the category mark when its fill and the pressed row need different keyline inks', async () => {
  const date = '2026-11-18';
  const color = '#555555';
  const fill = '#a0a0a0';
  await renderData(
    <KiCalendar
      date={date}
      view="day"
      locale="en-US"
      events={[{ id: 'release', title: 'Review', start: date, calendar: 'D' }]}
    />,
    [calendar],
    {
      scheme: 'light',
      tokens: {
        'ki-calendar-series-1': color,
        'ki-button-quaternary-neutral-active-bg': fill,
      },
    },
  );
  const event = screen.getByRole('button', { name: 'Review, All day, D' });
  await fireEvent(event, 'pressIn');
  const tokens = calendar.select({ scheme: 'light' });
  const result = eventMarkPaint(event, tokens['ki-calendar-event-mark-size']);
  expect(contrast(color, result.fill)).toBeLessThan(3);
  expect(Math.min(...result.ratios)).toBeGreaterThanOrEqual(3);
  expect(result.colors).toHaveLength(3);
});

it.each([
  { fill: '#ffffff', surface: '#ffffff' },
  { fill: '#8a8a8a', surface: '#00000089' },
  { fill: '#8a8a8a80', surface: '#00000089' },
  { fill: '#b7b7b7f1', surface: '#00000076' },
])(
  'S5 keeps a translucent event mark visible over $fill and $surface',
  async ({ fill, surface }) => {
    const date = '2026-11-18';
    const color = '#ffffff33';
    const page = '#ffffff';
    await renderData(
      <KiCalendar
        date={date}
        view="day"
        locale="en-US"
        events={[{ id: 'release', title: 'Review', start: date, calendar: 'D' }]}
      />,
      [calendar],
      {
        scheme: 'light',
        tokens: {
          'ki-calendar-series-1': color,
          'ki-calendar-bg': surface,
          'ki-surface-s0': page,
          'ki-button-quaternary-neutral-active-bg': fill,
        },
      },
    );
    const event = screen.getByRole('button', { name: 'Review, All day, D' });
    await fireEvent(event, 'pressIn');
    const tokens = calendar.select({ scheme: 'light' });
    const result = eventMarkPaint(event, tokens['ki-calendar-event-mark-size']);
    expect(result.fill).toEqual(painted(fill, result.surface));
    expect(Math.min(...result.ratios)).toBeGreaterThanOrEqual(3);
    expect(result.colors.length).toBeGreaterThan(1);
    expect(result.colors.every((ink) => paintColor(ink).opacity === 1)).toBe(true);
  },
);

it('S5 keeps a dark Calendar event mark visible over a white host', async () => {
  const date = '2026-11-18';
  const theme = themeSelector('onmars');
  await renderData(
    <View style={{ backgroundColor: '#ffffff' }}>
      <KiCalendar
        date={date}
        view="day"
        locale="en-US"
        events={[{ id: 'release', title: 'Review', start: date, calendar: 'D' }]}
      />
    </View>,
    [calendar],
    {
      theme,
      scheme: 'dark',
      tokens: {
        'ki-calendar-series-1': '#ffffff',
        'ki-calendar-bg': '#00000000',
        'ki-surface-s0': '#ffffff33',
        'ki-button-quaternary-neutral-active-bg': '#ffffff33',
      },
    },
  );
  const event = screen.getByRole('button', { name: 'Review, All day, D' });
  await fireEvent(event, 'pressIn');
  const result = eventMarkPaint(
    event,
    calendar.select({ scheme: 'dark' })['ki-calendar-event-mark-size'],
  );
  expect(Math.min(...result.ratios)).toBeGreaterThanOrEqual(3);
  expect(result.surface).toEqual(
    paintColor(theme({ scheme: 'dark' }).tokens['ki-surface-base']).rgb,
  );
});

it('S5 meets non-text contrast over arbitrary host backgrounds', async () => {
  const toHex = (channels: number[]) =>
    `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
  const byte = fc.integer({ min: 0, max: 255 });
  const alpha = fc.oneof(fc.constant(0), fc.constant(255), byte);
  const rgba = fc.tuple(byte, byte, byte, alpha).map(toHex);
  const rgb = fc.tuple(byte, byte, byte).map(toHex);
  const stacks = fc.record({
    mark: rgba,
    fill: rgba,
    surface: rgba,
    page: rgba,
    canvas: rgb,
    host: rgba,
  });
  const date = '2026-11-18';
  const component = (
    <KiCalendar
      date={date}
      view="day"
      locale="en-US"
      events={[{ id: 'release', title: 'Review', start: date, calendar: 'D' }]}
    />
  );
  const view = await render(dataView(<View>{component}</View>, [calendar], { scheme: 'light' }));
  const event = () => screen.getByRole('button', { name: 'Review, All day, D' });
  await fireEvent(event(), 'pressIn');
  const size = calendar.select({ scheme: 'light' })['ki-calendar-event-mark-size'];

  await fc.assert(
    fc.asyncProperty(stacks, async ({ mark, fill, surface, page, canvas, host }) => {
      await view.rerender(
        dataView(<View style={{ backgroundColor: host }}>{component}</View>, [calendar], {
          scheme: 'light',
          tokens: {
            'ki-calendar-series-1': mark,
            'ki-button-quaternary-neutral-active-bg': fill,
            'ki-calendar-bg': surface,
            'ki-surface-s0': page,
            'ki-surface-base': canvas,
          },
        }),
      );
      const result = eventMarkPaint(event(), size);
      expect(result.ratios.length).toBeGreaterThan(0);
      expect(Math.min(...result.ratios)).toBeGreaterThanOrEqual(3);
      expect(result.surface).toEqual(painted(surface, paintColor(canvas).rgb).map(Math.round));
      expect(result.fill).toEqual(painted(fill, result.surface));
    }),
    { numRuns: 2_000, seed: 234_005 },
  );
}, 60_000);

it.each([
  { scheme: 'light', base: '#00000000', backing: [255, 255, 255] },
  { scheme: 'dark', base: '#ffffff00', backing: [0, 0, 0] },
  { scheme: 'light', base: '#0000001a', backing: [229, 229, 229] },
] as const)(
  'S5 resolves a translucent base over the $scheme fallback ($base)',
  async ({ scheme, base, backing }) => {
    const date = '2026-11-18';
    await renderData(
      <View style={{ backgroundColor: '#ffffff' }}>
        <KiCalendar
          date={date}
          view="day"
          locale="en-US"
          events={[{ id: 'release', title: 'Review', start: date, calendar: 'D' }]}
        />
      </View>,
      [calendar],
      {
        scheme,
        tokens: { 'ki-calendar-bg': '#00000000', 'ki-surface-base': base },
      },
    );
    const heading = screen.getByRole('header');
    const event = screen.getByRole('button', { name: 'Review, All day, D' });
    const label = screen.getByText('Review, All day, D');
    const result = eventMarkPaint(
      event,
      calendar.select({ scheme })['ki-calendar-event-mark-size'],
    );
    expect(contrast(styles(heading).color, paintedBackdrop(heading))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(styles(label).color, result.fill)).toBeGreaterThanOrEqual(4.5);
    expect(result.surface).toEqual(backing);
  },
);

it('S5 keeps title contrast with a translucent Calendar background override', async () => {
  await renderData(<KiCalendar date="2026-11-18" view="day" locale="en-US" />, [calendar], {
    scheme: 'light',
    tokens: { 'ki-calendar-bg': '#00000080' },
  });
  const heading = screen.getByRole('header');
  const backing = paintedBackdrop(heading);
  expect(backing).toEqual([124, 123, 122]);
  expect(contrast(styles(heading).color, backing)).toBeGreaterThanOrEqual(4.5);
});

it('S5 keeps weekday contrast with a translucent Calendar background over a white host', async () => {
  await renderData(
    <View style={{ backgroundColor: '#ffffff' }}>
      <KiCalendar date="2026-11-18" view="week" locale="en-US" />
    </View>,
    [calendar],
    { scheme: 'light', tokens: { 'ki-calendar-bg': '#00000080' } },
  );
  const weekdays = screen.getAllByRole('columnheader');
  expect(weekdays).toHaveLength(7);
  expect(
    Math.min(...weekdays.map((day) => contrast(styles(day).color, paintedBackdrop(day)))),
  ).toBeGreaterThanOrEqual(4.5);
});

it.each([
  { scheme: 'light', background: '#777777', base: '#ffffff' },
  { scheme: 'dark', background: '#777777', base: '#000000' },
  { scheme: 'light', background: '#0000008b', base: '#ffffff' },
  { scheme: 'dark', background: '#ffffff75', base: '#000000' },
] as const)(
  'S5 keeps all Calendar text legible in $scheme on $background with branded neutral inks',
  async ({ scheme, background, base }) => {
    const date = '2026-11-18';
    await renderData(
      <KiCalendar
        date={date}
        view="week"
        locale="en-US"
        events={[{ id: 'release', title: 'Review', start: date }]}
      />,
      [calendar],
      {
        scheme,
        tokens: {
          'ki-calendar-bg': background,
          'ki-surface-base': base,
          'ki-surface-black': '#111111',
          'ki-surface-white': '#eeeeee',
        },
      },
    );
    const heading = screen.getByRole('header');
    expect(contrast(styles(heading).color, paintedBackdrop(heading))).toBeGreaterThanOrEqual(4.5);
    const unreadable = hosts('Text').flatMap((node) => {
      const ratio = contrast(styles(node).color, paintedBackdrop(node));
      return ratio < 4.5 ? [{ text: node.children, ratio }] : [];
    });
    expect(unreadable).toEqual([]);
  },
);

it.each(profiles)(
  'S5 keeps a distinct current-day cue through focus and press in %s',
  async (_label, theme, group, scheme, increasedContrast) => {
    jest.useFakeTimers({ now: new Date(2026, 10, 18, 12) });
    try {
      jest
        .spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled')
        .mockResolvedValue(increasedContrast);
      const canvas = paintColor(group.select({ scheme, increasedContrast })['ki-calendar-bg']).rgb;
      const selection = (day: number) => (
        <KiCalendar date={`2026-11-${String(day)}`} view="week" locale="en-US" />
      );
      const view = await renderData(selection(17), [group], { theme, scheme });
      for (const selected of [false, true]) {
        for (const date of [18, 19]) {
          await view.rerender(
            dataView(selection(selected ? date : 17), [group], { theme, scheme }),
          );
          const day = () =>
            screen.getByRole('button', {
              name: new RegExp(`^November ${String(date)}, 2026`, 'u'),
            });
          const numeral = () => styles(screen.getByText(String(date)));
          expect(state(day()).selected).toBe(selected);
          await fireEvent(day(), 'focus');
          expect(styles(day()).outlineWidth).toBeGreaterThan(0);
          expect(numeral().textDecorationLine).toBe(date === 18 ? 'underline' : undefined);
          const fill = painted(styles(day()).backgroundColor, canvas);
          if (date === 18) expect(contrast(numeral().color, fill)).toBeGreaterThanOrEqual(3);
          await fireEvent(day(), 'responderGrant', {
            nativeEvent: { pageX: 0, pageY: 0 },
            persist: jest.fn(),
          });
          expect(numeral().textDecorationLine).toBe(date === 18 ? 'underline' : undefined);
          const pressedFill = painted(styles(day()).backgroundColor, canvas);
          if (date === 18) expect(contrast(numeral().color, pressedFill)).toBeGreaterThanOrEqual(3);
          await fireEvent(day(), 'responderTerminate', { nativeEvent: {}, persist: jest.fn() });
          await fireEvent(day(), 'blur');
        }
      }
    } finally {
      jest.useRealTimers();
    }
  },
);
