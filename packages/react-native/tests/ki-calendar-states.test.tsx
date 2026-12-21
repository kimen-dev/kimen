// @native:ki-calendar
// @spec:234-ki-calendar
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, processColor, View } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { first, hosts, state, styles, svgStrokeColor } from './support.js';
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

function todayMarks(day: PaintNode) {
  return day.queryAll((node) => node.props.testID === 'kimen-calendar-today-mark');
}

it('S5 stacks selection and current-day cues when the selected fill matches an ordinary day', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
  try {
    await renderData(<KiCalendar date="2026-11-18" view="week" locale="en-US" />, [calendar], {
      scheme: 'light',
      tokens: {
        'ki-calendar-bg': '#ffffff',
        'ki-calendar-today-bg': '#000000',
        'ki-surface-primary-med-em': '#ffffff',
      },
    });
    const today = () => screen.getByRole('button', { name: 'November 19, 2026, Today' });
    expect(styles(today()).backgroundColor).toBe('#000000');
    await fireEvent.press(today());

    expect(state(today()).selected).toBe(true);
    expect(styles(today()).backgroundColor).toBe('#ffffff');
    expect(styles(screen.getByText('19')).textDecorationLine).toBe('underline');
    const marker = first(todayMarks(today()));
    expect(
      contrast(styles(marker).backgroundColor, paintedBackdrop(marker)),
    ).toBeGreaterThanOrEqual(3);
    expect(styles(screen.getByText('17')).textDecorationLine).toBeUndefined();
  } finally {
    jest.useRealTimers();
  }
});

it('S5 distinguishes today from the selected date before and after selection', async () => {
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
    expect(styles(screen.getByText('18')).textDecorationLine).toBe('underline');
    expect(styles(screen.getByText('19')).textDecorationLine).toBe('underline');
    expect(todayMarks(today())).toHaveLength(1);
    await fireEvent.press(today());
    expect(state(today()).selected).toBe(true);
    expect(styles(screen.getByText('19')).textDecorationLine).toBe('underline');
    expect(styles(screen.getByText('18')).textDecorationLine).toBeUndefined();
    expect(todayMarks(today())).toHaveLength(1);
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

function blend(rgb: number[], backdrop: number[], opacity: number) {
  return rgb.map((channel, index) => channel * opacity + (backdrop[index] ?? 0) * (1 - opacity));
}

function painted(color: unknown, backdrop: number[], viewOpacity = 1) {
  const { rgb, opacity } = paintColor(color);
  return blend(rgb, backdrop, opacity * viewOpacity);
}

function contrastRatio(foreground: number[], background: number[]) {
  const luminance = (rgb: number[]) =>
    rgb.reduce((sum, channel, index) => {
      const value = channel / 255;
      return (
        sum +
        ([0.2126, 0.7152, 0.0722][index] ?? 0) *
          (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function contrast(ink: unknown, background: number[]) {
  return contrastRatio(painted(ink, background), background);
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
    const innerBand = () =>
      day().queryAll((node) => {
        const style = styles(node);
        return (
          node.props.pointerEvents === 'none' &&
          style.position === 'absolute' &&
          style.inset === undefined &&
          Number(style.borderWidth) > 0
        );
      })[0];
    const unfocusedBand = innerBand() !== undefined;
    const visibleBands = () => {
      const indicator = styles(day());
      const inner = innerBand();
      if (!inner) throw new Error('Expected the inner focus band');
      return [
        ['inner band / selected fill', contrast(styles(inner).borderColor, paintedBackdrop(inner))],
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
    const resting = visibleBands();

    await fireEvent(day(), 'responderGrant', {
      nativeEvent: { pageX: 0, pageY: 0 },
      persist: jest.fn(),
    });
    const pairs = [...resting, ...visibleBands()];
    expect(pairs.filter(([, ratio]) => ratio < 3)).toEqual([]);
    expect(innerBand()).toBeDefined();
    await fireEvent(day(), 'responderTerminate', { nativeEvent: {}, persist: jest.fn() });
    await fireEvent(day(), 'blur');
    expect(styles(day()).outlineWidth).toBeUndefined();
    await waitFor(() => {
      expect(innerBand() !== undefined).toBe(unfocusedBand);
    });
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

it('S5 keeps Calendar control ink legible over a solid inset shadow at rest and on press', async () => {
  const shadow = [
    {
      color: '#000000',
      inset: true,
      offsetX: 0,
      offsetY: 0,
      blurRadius: 0,
      spreadDistance: 200,
    },
  ];
  const event = 'Review, All day, D, November 18, 2026';
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await renderData(
    <KiCalendar
      date="2026-11-18"
      view="day"
      locale="en-US"
      events={[{ id: 'review', title: 'Review', start: '2026-11-18', calendar: 'D' }]}
    />,
    [calendar],
    {
      scheme: 'light',
      tokens: {
        'ki-button-quaternary-neutral-rest-bg': '#ffffff',
        'ki-button-quaternary-neutral-active-bg': '#ffffff',
        'ki-button-quaternary-neutral-rest-fg': '#000000',
        'ki-button-quaternary-neutral-active-fg': '#000000',
        'ki-button-quaternary-rest-shadow': shadow,
        'ki-button-quaternary-active-shadow': shadow,
        'ki-calendar-series-1': '#000000',
      },
    },
  );
  // The chosen spread covers the whole control interior. Layers between the
  // shadow-bearing frame and the target determine the backdrop at the target.
  function shadowBackdrop(target: PaintNode) {
    const layers: string[] = [];
    let node = target;
    for (let parent = node.parent; parent; parent = node.parent) {
      const { backgroundColor, boxShadow } = styles(parent);
      const decoration = parent.children
        .slice(0, parent.children.indexOf(node))
        .find(
          (sibling): sibling is PaintNode =>
            typeof sibling !== 'string' && styles(sibling).boxShadow !== undefined,
        );
      if (boxShadow || decoration) {
        expect(boxShadow ?? (decoration && styles(decoration).boxShadow)).toEqual(shadow);
        expect(backgroundColor).toBe('#ffffff');
        return layers.reduce((canvas, color) => painted(color, canvas), paintColor('#000000').rgb);
      }
      if (typeof backgroundColor === 'string') layers.unshift(backgroundColor);
      node = parent;
    }
    throw new Error('Expected the authored inset shadow');
  }
  for (const name of ['Previous period', 'Next period', event]) {
    const button = () => screen.getByRole('button', { name });
    for (const pressed of [false, true]) {
      if (pressed) await fireEvent(button(), 'pressIn');
      const label = name === event ? screen.getByText('Review, All day, D') : periodGlyph(button());
      const ink = name === event ? styles(label).color : svgStrokeColor(label);
      expect(contrast(ink, shadowBackdrop(label))).toBeGreaterThanOrEqual(4.5);
      if (pressed) {
        const cue = first(pressCues(button()));
        expect(contrast(styles(cue).borderColor, shadowBackdrop(cue))).toBeGreaterThanOrEqual(3);
      }
      if (name === event) {
        const size = calendar.select({ scheme: 'light' })['ki-calendar-event-mark-size'];
        const band = themeSelector('onmars')({ scheme: 'light' }).tokens['ki-control-border-width'];
        const paint = eventMarkPaint(button(), size, band);
        expect(paint.fill).toEqual(shadowBackdrop(paint.mark));
        expect(paint.centerRatio).toBeGreaterThanOrEqual(3);
      }
    }
    await fireEvent(button(), 'pressOut');
  }
});

const markParts = (mark: PaintNode) => mark.queryAll((node) => node !== mark);

function eventMarkPaint(
  event: PaintNode,
  size: number | undefined,
  band: number,
  readParts = markParts,
  readStyle: ReadPaintStyle = styles,
) {
  if (size === undefined || size <= 0) throw new Error('Expected a positive Calendar mark size');
  const surface = paintedBackdrop(event);
  const views = event.queryAll((node) => node.type.startsWith('View'));
  const mark = first(
    views.filter((node) =>
      /^kimen-calendar-event-mark-\d+$/u.test(
        typeof node.props.testID === 'string' ? node.props.testID : '',
      ),
    ),
  );
  expect(mark.props.accessibilityElementsHidden).toBe(true);
  const failure = 'Calendar event mark needs visible paint and positive area';
  const groupOpacity = visibleOpacity(mark, readStyle, failure);
  expect(readStyle(mark)).toMatchObject({ width: size, height: size });
  const keylineCount = Number(String(mark.props.testID).split('-').at(-1));
  const parts = readParts(mark);
  const center = parts.at(-1);
  if (!center || readStyle(center).borderRadius !== size / 2)
    throw new Error('Expected the center disk of the Calendar event mark');
  const { backgroundColor: centerColor } = readStyle(center);
  expect(readStyle(center)).toMatchObject({
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: size / 2,
  });
  const keylines = parts.slice(0, -1);
  if (keylines.length !== keylineCount)
    throw new Error(
      `Expected ${String(keylineCount)} Calendar mark keylines, found ${String(keylines.length)}`,
    );
  if (keylineCount > 0) expect(band).toBeGreaterThan(0);
  const fill = paintedBackdrop(mark);
  let local = fill;
  let backdrop = fill;
  function scorePart(part: PaintNode, color: unknown) {
    if (paintColor(color).opacity <= 0) throw new Error(failure);
    local = painted(color, local, visibleOpacity(part, readStyle, failure, mark));
    // Composite the disk and keylines before applying the group opacity.
    const visible = blend(local, fill, groupOpacity);
    const ratio = contrastRatio(visible, backdrop);
    backdrop = visible;
    return ratio;
  }
  const keylineRatios = keylines.map((keyline, index) => {
    const outset = band * (keylineCount - index);
    const paint = readStyle(keyline);
    expect(paint).toMatchObject({
      position: 'absolute',
      top: -outset,
      bottom: -outset,
      start: -outset,
      end: -outset,
      borderRadius: size / 2 + outset,
    });
    return scorePart(keyline, paint.backgroundColor);
  });
  return {
    centerColor,
    centerRatio: scorePart(center, centerColor),
    keylineRatios,
    fill,
    surface,
    mark,
  };
}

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
    const band = theme({ scheme, ...settings }).tokens['ki-control-border-width'];
    const pairs: [string, number][] = [];
    for (const [index, category] of categories.entries()) {
      const event = () =>
        screen.getByRole('button', { name: `Review, All day, ${category}, November 18, 2026` });
      const token = first(series.slice(index));

      for (const phase of ['rest', 'pressed']) {
        if (phase === 'pressed') await fireEvent(event(), 'pressIn');
        const { centerColor, centerRatio, keylineRatios, fill } = eventMarkPaint(
          event(),
          tokenValues['ki-calendar-event-mark-size'],
          band,
        );
        expect(centerColor).toBe(tokenValues[token]);
        const label = screen.getByText(`Review, All day, ${category}`);
        expect(contrast(styles(label).color, fill)).toBeGreaterThanOrEqual(4.5);
        pairs.push([`${token} at ${phase}: mark center`, centerRatio]);
        for (const [layer, ratio] of keylineRatios.entries()) {
          pairs.push([`${token} at ${phase}: keyline ${String(layer + 1)}`, ratio]);
        }
      }
      await fireEvent(event(), 'pressOut');
    }
    expect(pairs.filter(([, ratio]) => ratio < 3)).toEqual([]);
  },
);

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
  const event = () => screen.getByRole('button', { name: 'Review, All day, D, November 18, 2026' });
  await fireEvent(event(), 'pressIn');
  const size = calendar.select({ scheme: 'light' })['ki-calendar-event-mark-size'];
  const band = themeSelector('onmars')({ scheme: 'light' }).tokens['ki-control-border-width'];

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
      const result = eventMarkPaint(event(), size, band);
      expect(result.centerRatio).toBeGreaterThanOrEqual(3);
      expect(Math.min(...result.keylineRatios)).toBeGreaterThanOrEqual(3);
      expect(result.surface).toEqual(painted(surface, paintColor(canvas).rgb).map(Math.round));
      expect(result.fill).toEqual(painted(fill, result.surface));
    }),
    { numRuns: 2_000, seed: 234_005 },
  );
}, 60_000);

it.each(profiles)(
  'S5 keeps a distinct current-day cue through focus and press in %s',
  async (_label, theme, group, scheme, increasedContrast) => {
    jest.useFakeTimers({ now: new Date(2026, 10, 18, 12) });
    try {
      jest
        .spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled')
        .mockResolvedValue(increasedContrast);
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
          const label = () => screen.getByText(String(date));
          const numeral = () => styles(label());
          const checkCues = () => {
            expect(numeral().textDecorationLine).toBe(
              selected || date === 18 ? 'underline' : undefined,
            );
            const marks = todayMarks(day());
            expect(marks).toHaveLength(date === 18 ? 1 : 0);
            for (const mark of marks) {
              expect(
                contrast(styles(mark).backgroundColor, paintedBackdrop(mark)),
              ).toBeGreaterThanOrEqual(3);
            }
          };
          expect(state(day()).selected).toBe(selected);
          checkCues();
          await fireEvent(day(), 'focus');
          expect(styles(day()).outlineWidth).toBeGreaterThan(0);
          checkCues();
          await fireEvent(day(), 'responderGrant', {
            nativeEvent: { pageX: 0, pageY: 0 },
            persist: jest.fn(),
          });
          checkCues();
          await fireEvent(day(), 'responderTerminate', { nativeEvent: {}, persist: jest.fn() });
          await fireEvent(day(), 'blur');
        }
      }
    } finally {
      jest.useRealTimers();
    }
  },
);

const calendarPalettes = [
  {
    name: 'opaque grey',
    scheme: 'light',
    background: '#777777',
    base: '#ffffff',
    ink: '#777777',
    fill: '#080808af',
    mark: '#c9c9c9',
  },
  {
    name: 'opaque grey in dark scheme',
    scheme: 'dark',
    background: '#777777',
    base: '#000000',
    ink: '#777777',
    fill: '#080808af',
    mark: '#c9c9c9',
  },
  {
    name: 'translucent light',
    scheme: 'light',
    background: '#00000080',
    base: '#ffffff',
    ink: '#808080',
    fill: '#ffffff',
    mark: '#ffffff33',
  },
  {
    name: 'translucent dark',
    scheme: 'dark',
    background: '#ffffff75',
    base: '#000000',
    ink: '#777777',
    fill: '#8a8a8a80',
    mark: '#ffffff33',
  },
  {
    name: 'transparent brand',
    scheme: 'light',
    background: 'transparent',
    base: '#bb4e2a',
    ink: '#bb4e2a',
    fill: 'transparent',
    mark: '#a4492d',
  },
  {
    name: 'translucent theme base',
    scheme: 'dark',
    background: 'transparent',
    base: '#ffffff80',
    ink: '#808080',
    fill: '#ffffff33',
    mark: '#ffffff',
  },
  {
    name: 'translucent theme base in light scheme',
    scheme: 'light',
    background: 'transparent',
    base: '#00000080',
    ink: '#808080',
    fill: '#ffffff33',
    mark: '#ffffff',
  },
  {
    name: 'transparent dark',
    scheme: 'dark',
    background: 'transparent',
    base: '#222222',
    ink: '#222222',
    fill: '#ffffff33',
    mark: '#ffffff',
  },
  {
    name: 'dark opaque brand',
    scheme: 'light',
    background: '#202020',
    base: '#ffffff',
    ink: '#282828',
    fill: '#202020',
    mark: '#282828',
  },
  {
    name: 'coincident selected focus',
    scheme: 'light',
    background: '#eeeeee',
    base: '#ffffff',
    ink: '#333333',
    fill: '#333333',
    mark: '#333333',
  },
  {
    name: 'translucent mark and row',
    scheme: 'light',
    background: '#00000089',
    base: '#ffffff',
    ink: '#c9c9c9',
    fill: '#8a8a8a',
    mark: '#ffffff33',
  },
  {
    name: 'fractional row boundary',
    scheme: 'light',
    background: '#00000076',
    base: '#ffffff',
    ink: '#777777',
    fill: '#b7b7b7f1',
    mark: '#ffffff33',
  },
  {
    name: 'pressed text threshold',
    scheme: 'light',
    background: '#ffffff',
    base: '#ffffff',
    ink: '#c9c9c9',
    fill: '#080808af',
    mark: '#555555',
  },
] as const;

const paletteSweep = calendarPalettes.flatMap((palette) =>
  [
    { name: 'branded neutrals', dark: '#b54a28', light: '#bb4e2a', host: '#ffffff' },
    { name: 'translucent neutrals', dark: '#19191944', light: '#40404055', host: '#33889980' },
    { name: 'branded grey neutrals', dark: '#111111', light: '#eeeeee', host: '#181818' },
  ].map(({ name, ...values }) => ({ ...palette, ...values, label: `${palette.name}, ${name}` })),
);

type PaintNode = ReturnType<typeof screen.getByRole>;
type ReadPaintStyle = (node: PaintNode) => ReturnType<typeof styles>;

function periodGlyph(control: PaintNode) {
  const glyph = first(
    control.queryAll((node) => node.type === 'RNSVGGroup' && node.props.stroke !== undefined),
  );
  expect(glyph.queryAll((node) => node.type === 'RNSVGPath')).toHaveLength(1);
  expect(Number(glyph.props.strokeWidth)).toBeGreaterThan(0);
  return glyph;
}

function textHosts(root: PaintNode) {
  return root.type === 'Text' ? [root] : root.queryAll((node) => node.type === 'Text');
}

function textContent(node: PaintNode) {
  return node.children.filter((child) => typeof child === 'string').join('');
}

const measuredAreas = new Set<string>();

function visibleOpacity(
  target: PaintNode,
  readStyle: ReadPaintStyle,
  failure: string,
  stop: PaintNode | null = null,
) {
  let opacity = 1;
  for (let node: PaintNode | null = target; node && node !== stop; node = node.parent) {
    const style = readStyle(node);
    const dimensions = [style.width, style.height, style.maxWidth, style.maxHeight];
    if (style.display === 'none' || dimensions.some((size) => size === 0 || size === '0%'))
      throw new Error(failure);
    if (typeof style.opacity === 'number') opacity *= style.opacity;
  }
  if (!(opacity > 0)) throw new Error(failure);
  return opacity;
}

function checkLayoutArea(
  root: PaintNode,
  label: PaintNode,
  readStyle: ReadPaintStyle,
  failure: string,
  target = label,
  minimum = 0,
) {
  const font = readStyle(label);
  if (!(Number(font.fontSize) > 0 && Number(font.lineHeight) > 0)) throw new Error(failure);
  const probe = process.env.KIMEN_NOTE_YOGA;
  if (!probe) return;

  const rows: string[] = [];
  let targetIndex = -1;
  function add(node: PaintNode, parent: number) {
    const style = readStyle(node);
    if (node !== target && style.position === 'absolute') return;
    const fields = Object.entries(style).flatMap(([name, value]) =>
      /^(?:(?:min|max)?(?:Width|Height)|width|height|flex\w*|align\w*|justifyContent|direction|gap|(?:row|column)Gap|padding\w*|margin\w*|position|inset|top|bottom|start|end|left|right|borderWidth)$/u.test(
        name,
      ) &&
      (typeof value === 'string' || typeof value === 'number')
        ? [`${name} ${JSON.stringify(String(value))}`]
        : [],
    );
    const index = rows.length;
    if (node === target) targetIndex = index;
    rows.push([parent, node === label ? 'text' : 'view', fields.length, ...fields].join(' '));
    if (node !== label) {
      for (const child of node.children) if (typeof child !== 'string') add(child, index);
    }
  }
  add(root, -1);
  const cell = root.props.role === 'cell' ? root : root.parent;
  const width = cell?.props.role === 'cell' ? Number(readStyle(cell).width) : 360;
  const args = [textContent(label), width, font.fontSize, font.lineHeight].map(String);
  const measureLabel = target === label;
  if (!measureLabel) args.push('all');
  const input = rows.join('\n');
  const key = JSON.stringify([args, input, targetIndex, minimum]);
  // The palette and press paint change independently of the layout.
  if (measuredAreas.has(key)) return;
  const output = execFileSync(probe, args, {
    encoding: 'utf8',
    input,
  }).trim();
  const bounds = output.split('\n')[measureLabel ? 0 : targetIndex] ?? '';
  const [left = NaN, top = NaN, right = NaN, bottom = NaN] = bounds.split(' ').map(Number);
  if (!(right > left && bottom > top && right - left >= minimum && bottom - top >= minimum)) {
    throw new Error(`${failure} (measured ${String(right - left)} × ${String(bottom - top)} dp)`);
  }
  measuredAreas.add(key);
}

function pressCues(control: PaintNode) {
  return control.queryAll(
    (node) => node.props.pointerEvents === 'none' && styles(node).inset !== undefined,
  );
}

it.each(['Today', 'Month'])(
  'S5 gives the %s control immediate press feedback with reduced motion',
  async (name) => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await renderData(<KiCalendar date="2026-11-18" view="month" locale="en-US" />, [calendar], {
      scheme: 'light',
    });
    const control = () => screen.getByRole('button', { name });
    const paint = () => styles(first(control().queryAll((node) => node.type.startsWith('View'))));
    const restingFill = paint().backgroundColor;
    expect(pressCues(control())).toHaveLength(0);

    await fireEvent(control(), 'pressIn');
    expect(paint().backgroundColor).toBe(restingFill);
    expect(paint().transform).toBeUndefined();
    expect(pressCues(control())).toHaveLength(1);
    const cue = first(pressCues(control()));
    const { borderWidth, borderColor } = styles(cue);
    expect(visibleStroke(borderWidth, borderColor)).toBe(true);
    expect(contrast(borderColor, paintedBackdrop(cue))).toBeGreaterThanOrEqual(3);

    await fireEvent(control(), 'pressOut');
    expect(paint().backgroundColor).toBe(restingFill);
    expect(pressCues(control())).toHaveLength(0);
  },
);

function visibleStroke(width: unknown, color: unknown): boolean {
  return (
    typeof width === 'number' &&
    width > 0 &&
    typeof color === 'string' &&
    paintColor(color).opacity > 0
  );
}

async function verifyCalendarPalette(
  palette: (typeof paletteSweep)[number],
  readStyle: ReadPaintStyle = styles,
  readMarkParts = markParts,
  readTextHosts = textHosts,
): Promise<void> {
  const { scheme, background, base, ink, fill, mark, dark, light, host } = palette;
  const categories = ['D', 'A', 'B', 'Work'];
  const date = '2026-11-18';
  const opaqueViewOverride = palette.name === 'pressed text threshold';
  const selectedViewFill = opaqueViewOverride ? '#eeeeee' : ink;
  const unselectedViewFill = opaqueViewOverride ? '#000000' : 'transparent';
  const events = categories.map((calendar) => ({
    id: calendar,
    title: 'Review',
    start: date,
    calendar,
  }));
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
  try {
    await renderData(
      <View style={{ backgroundColor: host }}>
        <KiCalendar date={date} view="month" locale="en-US" events={events} />
      </View>,
      [calendar],
      {
        scheme,
        theme: (input) => themeSelector('onmars')({ ...input, increasedContrast: true }),
        tokens: {
          'ki-calendar-bg': background,
          'ki-calendar-fg': ink,
          'ki-calendar-line-color': ink,
          'ki-segmented-track-bg': 'transparent',
          'ki-calendar-today-bg': ink,
          'ki-calendar-today-fg': ink,
          'ki-calendar-series-1': mark,
          'ki-calendar-series-2': ink,
          'ki-calendar-series-3': '#ffffff33',
          'ki-calendar-series-4': dark,
          'ki-surface-base': base,
          'ki-surface-black': dark,
          'ki-surface-white': light,
          'ki-focus-ring-color': ink,
          'ki-button-focus-ring-color': ink,
          'ki-surface-primary-med-em': ink,
          'ki-text-primary-on-primary': ink,
          'ki-state-layer-pressed': '#77777740',
          'ki-button-outline-rest-border': ink,
          'ki-button-quaternary-neutral-rest-border': ink,
          'ki-button-quaternary-neutral-active-border': ink,
          'ki-button-quaternary-neutral-rest-bg': unselectedViewFill,
          'ki-button-quaternary-neutral-active-bg': fill,
          'ki-button-quaternary-neutral-active-fg': ink,
          'ki-button-quaternary-selected-bg': selectedViewFill,
          'ki-button-quaternary-selected-fg': ink,
        },
      },
    );
    const heading = screen.getByRole('header');
    const backing = paintedBackdrop(heading);
    const opaqueBase = painted(
      base,
      paintColor(scheme === 'light' ? '#ffffff' : '#000000').rgb,
    ).map(Math.round);
    expect(backing).toEqual(painted(background, opaqueBase).map(Math.round));
    const size = calendar.select({ scheme })['ki-calendar-event-mark-size'];
    const markBand = themeSelector('onmars')({ scheme }).tokens['ki-control-border-width'];
    const failures = new Map<string, { ratio: number; minimum: number }>();
    function checkRatio(pair: string, ratio: number, minimum: number) {
      if (ratio < minimum && ratio < (failures.get(pair)?.ratio ?? minimum)) {
        failures.set(pair, { ratio, minimum });
      }
    }
    function paintedFill(node: ReturnType<typeof screen.getByRole>) {
      const fill = readStyle(node).backgroundColor;
      const behind = paintedBackdrop(node);
      return fill === undefined ? behind : painted(fill, behind);
    }
    function checkStroke(
      pair: string,
      node: PaintNode,
      width: unknown,
      color: unknown,
      behind: number[],
    ) {
      const failure = `${pair} needs a visible stroke with positive area`;
      if (!visibleStroke(width, color)) throw new Error(failure);
      const opacity = visibleOpacity(node, readStyle, failure);
      let root = node;
      while (root.parent && textHosts(root).length === 0) root = root.parent;
      checkLayoutArea(root, first(textHosts(root)), readStyle, failure, node);
      checkRatio(pair, contrastRatio(painted(color, behind, opacity), behind), 3);
    }
    function checkBorder(pair: string, node: PaintNode) {
      const { borderWidth, borderColor } = readStyle(node);
      checkStroke(pair, node, borderWidth, borderColor, paintedFill(node));
    }
    function checkOutline(pair: string, node: PaintNode) {
      const { outlineWidth, outlineColor } = readStyle(node);
      checkStroke(pair, node, outlineWidth, outlineColor, paintedBackdrop(node));
    }
    function checkBlur(node: PaintNode) {
      const { outlineWidth, outlineColor } = readStyle(node);
      expect(visibleStroke(outlineWidth, outlineColor)).toBe(false);
    }
    function checkText() {
      for (const node of readTextHosts(screen.container)) {
        checkVisibleLabel(node, textContent(node), 'text');
      }
    }
    function checkVisibleLabel(control: PaintNode, expected: string, phase: string) {
      const failure = `${expected} ${phase} needs a visible label with positive area`;
      const label = readTextHosts(control).find((node) => textContent(node).trim() === expected);
      if (!label || expected.trim() === '') throw new Error(failure);
      const color = readStyle(label).color;
      if (paintColor(color).opacity <= 0) throw new Error(failure);
      const opacity = visibleOpacity(label, readStyle, failure);
      checkLayoutArea(control, label, readStyle, failure);
      const behind = paintedBackdrop(label);
      const glyph = painted(color, behind, opacity);
      checkRatio(`${expected} ${phase} visible label`, contrastRatio(glyph, behind), 4.5);
      return label;
    }
    checkVisibleLabel(heading, 'November 2026', 'heading');
    const weekdays = [
      ['Sunday', 'Sun'],
      ['Monday', 'Mon'],
      ['Tuesday', 'Tue'],
      ['Wednesday', 'Wed'],
      ['Thursday', 'Thu'],
      ['Friday', 'Fri'],
      ['Saturday', 'Sat'],
    ] as const;
    expect(screen.getAllByRole('columnheader')).toHaveLength(weekdays.length);
    for (const [name, abbreviation] of weekdays) {
      checkVisibleLabel(screen.getByRole('columnheader', { name }), abbreviation, 'weekday');
    }
    const frame = heading.parent;
    if (!frame) throw new Error('Expected the Calendar frame');
    checkBorder('Calendar frame border', frame);
    const weeks = hosts('View')
      .filter((node) => node.props.role === 'row')
      .slice(1);
    expect(weeks).toHaveLength(5);
    let unavailable = 0;
    for (const week of weeks) {
      expect(styles(week).borderTopWidth).toBeGreaterThan(0);
      checkRatio('week divider', contrast(styles(week).borderTopColor, paintedBackdrop(week)), 3);
      const slots = week.children.filter((node) => typeof node !== 'string');
      expect(slots).toHaveLength(7);
      for (const [index, slot] of slots.entries()) {
        expect(styles(slot).borderStartWidth ?? 0).toBe(index === 0 ? 0 : 1);
        if (index > 0)
          checkRatio('day slot border', contrast(styles(slot).borderStartColor, backing), 3);
        if (slot.props.role !== 'cell') {
          expect(slot.children).toHaveLength(0);
          expect(slot.props.onPress).toBeUndefined();
          unavailable += 1;
        }
      }
    }
    expect(unavailable).toBe(5);
    const button = (name: string) => screen.getByRole('button', { name });
    const controlPaint = (name: string) =>
      first(button(name).queryAll((node) => node.type.startsWith('View')));
    await fireEvent.press(button('+2 more'));
    expect(state(button('+2 more')).expanded).toBe(true);
    for (const [name, caption] of [
      ...['Today', 'Previous period', 'Next period', 'Month', 'Week', 'Day', '+2 more'].map(
        (name) => [name, name] as const,
      ),
      ...categories.map((category, index) => {
        const caption = index < 2 ? 'All day Review' : `Review, All day, ${category}`;
        const name = `${caption}${index < 2 ? `, ${category}` : ''}, November 18, 2026`;
        return [name, caption] as const;
      }),
    ]) {
      await fireEvent(button(name), 'focus');
      const restingFill = paintedFill(controlPaint(name));
      for (const phase of ['rest', 'pressed', 'released']) {
        if (phase === 'pressed') await fireEvent(button(name), 'pressIn');
        if (phase === 'released') await fireEvent(button(name), 'pressOut');
        const control = controlPaint(name);
        const arrow = name === 'Previous period' || name === 'Next period';
        const label = arrow ? undefined : checkVisibleLabel(button(name), caption, phase);
        if (arrow) {
          const glyph = periodGlyph(button(name));
          checkRatio(
            `${name} ${phase} glyph`,
            contrast(svgStrokeColor(glyph), paintedBackdrop(glyph)),
            4.5,
          );
        }
        checkOutline(`${name} ${phase} outline`, control);
        if (name === 'Today') checkBorder(`${name} ${phase} border`, control);
        else expect(paintColor(readStyle(control).borderColor).opacity).toBe(0);
        expect(readStyle(control).transform).toBeUndefined();
        const cues = pressCues(control);
        if (phase === 'pressed' && contrastRatio(restingFill, paintedFill(control)) < 3) {
          expect(cues).toHaveLength(1);
          checkBorder(`${name} press cue`, first(cues));
        } else {
          expect(cues).toHaveLength(0);
        }
        if (phase === 'released') expect(paintedFill(control)).toEqual(restingFill);
        if (name === 'Month') {
          expect(readStyle(control).backgroundColor).toBe(selectedViewFill);
          const needsCue = [unselectedViewFill, fill].some(
            (other) =>
              contrastRatio(painted(selectedViewFill, backing), painted(other, backing)) < 3,
          );
          expect(readStyle(screen.getByText('Month')).textDecorationLine).toBe(
            needsCue ? 'underline' : undefined,
          );
        }
        if ((name === 'Week' || name === 'Day') && phase === 'rest') {
          expect(readStyle(control).backgroundColor).toBe(unselectedViewFill);
        }
        if (name.includes('Review') && label) {
          const paint = eventMarkPaint(button(name), size, markBand, readMarkParts, readStyle);
          checkLayoutArea(
            button(name),
            label,
            readStyle,
            `${name} ${phase} event mark needs positive area`,
            paint.mark,
          );
          checkRatio(`${name} ${phase} mark center`, paint.centerRatio, 3);
          for (const [layer, ratio] of paint.keylineRatios.entries()) {
            checkRatio(`${name} ${phase} mark keyline ${String(layer + 1)}`, ratio, 3);
          }
        }
      }
      await fireEvent(button(name), 'blur');
      checkBlur(controlPaint(name));
    }
    async function verifyDay(number: number, selected: boolean, today: boolean) {
      const name = `November ${String(number)}, 2026${today ? ', Today' : ''}`;
      const label = () => screen.getByText(String(number));
      const restPaint = paintedBackdrop(label());
      const checkCues = (phase: string) => {
        expect(state(button(name)).selected).toBe(selected);
        expect(readStyle(label()).textDecorationLine).toBe(
          selected || today ? 'underline' : undefined,
        );
        const numeral = checkVisibleLabel(button(name), String(number), phase);
        const marks = todayMarks(button(name));
        expect(marks).toHaveLength(today ? 1 : 0);
        for (const mark of marks) {
          const { width, height, backgroundColor } = readStyle(mark);
          const failure = `${name} today mark needs visible paint and positive area`;
          const opacity = visibleOpacity(mark, readStyle, failure);
          if (!visibleStroke(width, backgroundColor) || !(Number(height) > 0))
            throw new Error(failure);
          checkLayoutArea(button(name), numeral, readStyle, failure, mark);
          const behind = paintedBackdrop(mark);
          checkRatio(
            `${name} today mark`,
            contrastRatio(painted(backgroundColor, behind, opacity), behind),
            3,
          );
        }
      };
      const band = (press: boolean) =>
        first(
          button(name).queryAll((node) => {
            const style = readStyle(node);
            return (
              node.props.pointerEvents === 'none' &&
              style.position === 'absolute' &&
              (style.inset !== undefined) === press
            );
          }),
        );
      checkCues('rest');
      await fireEvent(button(name), 'focus');
      for (const phase of ['rest', 'pressed']) {
        if (phase === 'pressed')
          await fireEvent(button(name), 'responderGrant', {
            nativeEvent: { pageX: 0, pageY: 0 },
            persist: jest.fn(),
          });
        const day = button(name);
        checkOutline(`${name} ${phase} outline`, day);
        if (selected || today) expect(readStyle(day).backgroundColor).toBe(ink);
        if (!selected && !today && phase === 'pressed')
          expect(readStyle(day).backgroundColor).toBe(fill);
        if (selected) {
          checkBorder(`${name} ${phase} inner band`, band(false));
        }
        if (phase === 'pressed' && contrastRatio(restPaint, paintedBackdrop(label())) < 3) {
          checkBorder(`${name} press cue`, band(true));
        }
        checkCues(phase);
      }
      await fireEvent(button(name), 'responderTerminate', { nativeEvent: {}, persist: jest.fn() });
      await waitFor(() => {
        expect(pressCues(button(name))).toHaveLength(0);
        expect(paintedBackdrop(label())).toEqual(restPaint);
      });
      await fireEvent(button(name), 'blur');
      checkBlur(button(name));
      checkCues('released');
    }
    await verifyDay(17, false, false);
    await verifyDay(18, true, false);
    await verifyDay(19, false, true);
    await fireEvent.press(button('November 19, 2026, Today'));
    await verifyDay(19, true, true);
    await verifyDay(18, false, false);
    checkText();
    expect(Object.fromEntries(failures)).toEqual({});
  } finally {
    jest.useRealTimers();
  }
}

it.each(paletteSweep)(
  'S5 sweeps Calendar paint on $label',
  (palette) => verifyCalendarPalette(palette),
  15_000,
);

it.each([
  { fault: 'zero-width outline', diagnostic: /Today rest outline.*visible/iu },
  { fault: 'transparent outline', diagnostic: /Today rest outline.*visible/iu },
  { fault: 'missing frame border', diagnostic: /calendar frame border.*visible/iu },
])('S5 sweep rejects a $fault', async ({ fault, diagnostic }) => {
  const corruptStroke = (node: PaintNode) => {
    const paint = styles(node);
    if (fault === 'zero-width outline' && paint.outlineColor !== undefined) {
      return { ...paint, outlineWidth: 0 };
    }
    if (fault === 'transparent outline' && paint.outlineColor !== undefined) {
      return { ...paint, outlineColor: 'transparent' };
    }
    if (fault === 'missing frame border' && node === screen.getByRole('header').parent) {
      return { ...paint, borderWidth: undefined, borderColor: undefined };
    }
    return paint;
  };
  await expect(verifyCalendarPalette(first(paletteSweep), corruptStroke)).rejects.toThrow(
    diagnostic,
  );
});

it('S5 sweep rejects a missing center disk even when the keylines are visible', async () => {
  const omitCenter = (mark: PaintNode) => {
    const parts = markParts(mark);
    return parts.length > 1 ? parts.slice(0, -1) : parts;
  };
  await expect(verifyCalendarPalette(first(paletteSweep), styles, omitCenter)).rejects.toThrow(
    /center disk/u,
  );
});

it('S5 sweep rejects a missing keyline even when the center disk is visible', async () => {
  const omitFirstKeyline = (mark: PaintNode) => {
    const parts = markParts(mark);
    return parts.length > 1 ? parts.slice(1) : parts;
  };
  await expect(
    verifyCalendarPalette(first(paletteSweep), styles, omitFirstKeyline),
  ).rejects.toThrow(/mark keylines/u);
});

it('S5 sweep rejects a missing Today label even when its accessible name is present', async () => {
  const omitTodayLabel = (root: PaintNode) =>
    textHosts(root).filter((node) => textContent(node) !== 'Today');
  await expect(
    verifyCalendarPalette(first(paletteSweep), styles, markParts, omitTodayLabel),
  ).rejects.toThrow(/Today.*visible label/u);
});

it('S5 sweep rejects a missing weekday abbreviation with its column header still accessible', async () => {
  const omitSunday = (root: PaintNode) =>
    textHosts(root).filter((node) => textContent(node) !== 'Sun');
  await expect(
    verifyCalendarPalette(first(paletteSweep), styles, markParts, omitSunday),
  ).rejects.toThrow(/Sun weekday.*visible label/u);
});

it('S5 sweep rejects a transparent Calendar title even when its header role remains', async () => {
  const hideTitle = (node: PaintNode) =>
    node === screen.getByRole('header') ? { ...styles(node), opacity: 0 } : styles(node);
  await expect(verifyCalendarPalette(first(paletteSweep), hideTitle)).rejects.toThrow(
    /November 2026 heading.*visible label/u,
  );
});

it.each([{ opacity: 0 }, { width: 0 }])(
  'S5 sweep rejects an invisible fallback press band with %j under reduced motion',
  async (patch) => {
    const hidePressBand = (node: PaintNode) => {
      const paint = styles(node);
      return node.props.pointerEvents === 'none' && paint.inset !== undefined
        ? { ...paint, ...patch }
        : paint;
    };
    await expect(verifyCalendarPalette(first(paletteSweep), hidePressBand)).rejects.toThrow(
      /Today press cue.*visible stroke/u,
    );
  },
);

it.each([
  {
    name: 'invisible Today dot',
    matches: (node: PaintNode) => node.props.testID === 'kimen-calendar-today-mark',
    opacity: 0,
    diagnostic: /today mark.*visible/u,
  },
  {
    name: 'invisible event marker container',
    matches: (node: PaintNode) =>
      String(node.props.testID).startsWith('kimen-calendar-event-mark-'),
    opacity: 0,
    diagnostic: /event mark.*visible/u,
  },
  {
    name: 'faint event marker container',
    matches: (node: PaintNode) =>
      String(node.props.testID).startsWith('kimen-calendar-event-mark-'),
    opacity: 0.01,
    diagnostic: /mark center/u,
  },
])('S5 sweep rejects an $name', async ({ matches, opacity, diagnostic }) => {
  const hideMark = (node: PaintNode) => {
    const paint = styles(node);
    return matches(node) ? { ...paint, opacity } : paint;
  };
  await expect(verifyCalendarPalette(first(paletteSweep), hideMark)).rejects.toThrow(diagnostic);
});

it.each([
  { fault: 'transparent', patch: { color: 'transparent' } },
  { fault: 'hidden', patch: { opacity: 0 } },
  { fault: 'zero-width', patch: { width: 0 } },
])('S5 sweep rejects a $fault Today label', async ({ patch }) => {
  const corruptText = (node: PaintNode) => {
    const paint = styles(node);
    return node.type === 'Text' && textContent(node) === 'Today' ? { ...paint, ...patch } : paint;
  };
  await expect(verifyCalendarPalette(first(paletteSweep), corruptText)).rejects.toThrow(
    /Today rest.*visible label/u,
  );
});

it('S5 sweep rejects a label with no layout space inside its control', async () => {
  const constrainTodayLabel = (node: PaintNode) => {
    const paint = styles(node);
    const wrapsToday = node.children.some(
      (child) =>
        typeof child !== 'string' && child.type === 'Text' && textContent(child) === 'Today',
    );
    return wrapsToday
      ? { ...paint, width: process.env.KIMEN_NOTE_YOGA ? 2 : 0, paddingStart: 1, paddingEnd: 1 }
      : paint;
  };
  await expect(verifyCalendarPalette(first(paletteSweep), constrainTodayLabel)).rejects.toThrow(
    /Today rest.*positive area/u,
  );
});

it.each([
  { unselected: '#000000', marker: undefined },
  { unselected: '#eeeeee', marker: 'underline' },
])(
  'S5 preserves a pale selection alongside $unselected view controls',
  async ({ unselected, marker }) => {
    await renderData(<KiCalendar date="2026-11-18" view="month" locale="en-US" />, [calendar], {
      scheme: 'light',
      tokens: {
        'ki-calendar-bg': '#ffffff',
        'ki-button-quaternary-selected-bg': '#eeeeee',
        'ki-button-quaternary-neutral-rest-bg': unselected,
        'ki-button-quaternary-neutral-active-bg': unselected,
      },
    });
    const button = (name: string) => screen.getByRole('button', { name });
    const fill = (name: string) =>
      styles(first(button(name).queryAll((node) => node.type.startsWith('View')))).backgroundColor;
    expect(fill('Month')).toBe('#eeeeee');
    expect(fill('Week')).toBe(unselected);
    expect(styles(screen.getByText('Month')).textDecorationLine).toBe(marker);
    expect(styles(screen.getByText('Week')).textDecorationLine).toBeUndefined();
    await fireEvent(button('Month'), 'focus');
    await fireEvent(button('Month'), 'pressIn');
    expect(fill('Month')).toBe('#eeeeee');
    await fireEvent(button('Month'), 'pressOut');
    await fireEvent(button('Month'), 'blur');
    const label = screen.getByText('Month');
    expect(styles(label).textDecorationLine).toBe(marker);
    expect(contrast(styles(label).color, paintedBackdrop(label))).toBeGreaterThanOrEqual(4.5);
  },
);

it.each([undefined, 'transparent'])(
  'S5 keeps the Onmars today tint and shows a press with %s state paint',
  async (override) => {
    const theme = themeSelector('onmars');
    const settings = { scheme: 'light' } as const;
    const wash = override ?? theme(settings).tokens['ki-state-layer-pressed'];
    jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
    try {
      await renderData(<KiCalendar date="2026-11-18" view="week" locale="en-US" />, [calendar], {
        ...settings,
        tokens: { 'ki-state-layer-pressed': wash },
      });
      const today = () => screen.getByRole('button', { name: 'November 19, 2026, Today' });
      const label = () => screen.getByText('19');
      const pressMarks = () =>
        today().queryAll(
          (node) => node.props.pointerEvents === 'none' && Number(styles(node).borderWidth) > 0,
        );
      const rest = paintedBackdrop(label());
      expect(styles(today()).backgroundColor).toBe('#ffebe5');
      expect(todayMarks(today())).toHaveLength(1);
      expect(pressMarks()).toHaveLength(0);
      await fireEvent(today(), 'responderGrant', {
        nativeEvent: { pageX: 0, pageY: 0 },
        persist: jest.fn(),
      });
      expect(styles(today()).backgroundColor).toBe('#ffebe5');
      expect(paintedBackdrop(label())).toEqual(painted(wash, rest));
      expect(todayMarks(today())).toHaveLength(1);
      expect(contrast(styles(label()).color, paintedBackdrop(label()))).toBeGreaterThanOrEqual(4.5);
      const mark = first(pressMarks());
      expect(contrast(styles(mark).borderColor, paintedBackdrop(mark))).toBeGreaterThanOrEqual(3);
      await fireEvent(today(), 'responderTerminate', { nativeEvent: {}, persist: jest.fn() });
      await waitFor(() => {
        expect(pressMarks()).toHaveLength(0);
      });
    } finally {
      jest.useRealTimers();
    }
  },
);

it('S5 measures a 44 × 44 dp date control in the narrow month grid', async () => {
  await renderData(<KiCalendar date="2026-11-18" view="month" locale="en-US" />, [calendar]);
  const button = screen.getByRole('button', { name: /^November 18, 2026/u });
  const cell = button.parent;
  if (!cell) throw new Error('Missing date cell');
  checkLayoutArea(cell, first(textHosts(button)), styles, 'Date target is too small', button, 44);
});
