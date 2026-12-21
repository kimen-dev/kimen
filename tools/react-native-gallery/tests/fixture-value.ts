import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { Platform, StyleSheet, processColor } from 'react-native';
import type { ColorValue, ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';
import { linearActivityFraction } from '../../../packages/elements/src/components/ki-progress/ki-progress.math';
import type { FixtureNode } from '../src/model';
import { fixtureNodes } from '../src/model';
import { inspectChart } from './chart-output';
import { renderedText, visible } from './rendered-invariants';

const role = (host: TestInstance) => host.props['role'] ?? host.props['accessibilityRole'];
const style = (host: TestInstance): ViewStyle => StyleSheet.flatten(host.props['style']) ?? {};
const number = (props: FixtureNode['props'], key: string, fallback: number) => {
  const value = props[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
};
const close = (actual: number | undefined, expected: number) =>
  actual !== undefined && Math.abs(actual - expected) < 1e-6;
const format = (value: number, props: FixtureNode['props']) => {
  const locale = typeof props['lang'] === 'string' ? props['lang'] : undefined;
  const options =
    typeof props['format'] === 'object' && props['format'] !== null
      ? (props['format'] as Intl.NumberFormatOptions)
      : undefined;
  return new Intl.NumberFormat(locale, options).format(value);
};

function range(node: FixtureNode, defaultMax: number) {
  const min = number(node.props, 'min', 0);
  const max = Math.max(min, number(node.props, 'max', defaultMax));
  const now = Math.max(min, Math.min(max, number(node.props, 'value', min)));
  return { min, max, now, fraction: min === max ? 0 : (now - min) / (max - min) };
}

function accessibilityRange(
  host: TestInstance,
  expected: ReturnType<typeof range>,
  reading?: string,
) {
  const value = host.props['accessibilityValue'];
  return (
    (value?.now === expected.now && value?.min === expected.min && value?.max === expected.max) ||
    (reading !== undefined &&
      value?.now === undefined &&
      typeof value?.text === 'string' &&
      value.text.includes(reading))
  );
}

function visibleDashFraction(host: TestInstance | undefined) {
  if (!host || !rgbaPaint(host.props['stroke'])) return;
  const segments = host.props['strokeDasharray'] as readonly number[] | undefined;
  return segments?.length === 2 ? Number(segments[0]) / Number(segments[1]) : undefined;
}

function rgbaPaint(value: unknown) {
  const raw =
    typeof value === 'object' && value !== null && 'payload' in value ? value.payload : value;
  const argb = typeof raw === 'string' ? processColor(raw as ColorValue) : raw;
  return typeof argb === 'number' && argb >>> 24 > 0;
}

type Report = (part: string) => void;

function verifyIndicator(example: TestInstance, node: FixtureNode, report: Report) {
  const count = number(node.props, 'count', 0);
  const position = Math.max(1, Math.min(count, number(node.props, 'current', 1)));
  const label = [node.props['label'], `${position} / ${count}`].filter(Boolean).join(', ');
  const [graphic] = example.queryAll((host) => role(host) === 'image' && visible(host));
  if (graphic?.props['accessibilityLabel'] !== label)
    report(`accessible position should be ${label}`);
  const dots =
    graphic?.children.filter(
      (child): child is TestInstance => typeof child !== 'string' && visible(child),
    ) ?? [];
  const active = dots.flatMap((dot, index) =>
    Number(style(dot).borderWidth) > 0 ? [index + 1] : [],
  );
  if (dots.length !== count || active.length !== 1 || active[0] !== position)
    report(`visible dot ${position} should be the only current dot among ${count}`);
}

function formattedNumber(node: FixtureNode) {
  const {
    currency,
    formatStyle,
    maximumFractionDigits,
    minimumFractionDigits,
    notation,
    unit,
    value,
  } = node.props;
  if (typeof value !== 'number') return;
  return new Intl.NumberFormat(undefined, {
    style: (formatStyle ??
      (currency ? 'currency' : 'decimal')) as Intl.NumberFormatOptions['style'],
    ...(typeof currency === 'string' ? { currency } : {}),
    ...(typeof unit === 'string' ? { unit } : {}),
    ...(notation === 'compact' ? { notation } : {}),
    ...(typeof maximumFractionDigits === 'number' ? { maximumFractionDigits } : {}),
    ...(typeof minimumFractionDigits === 'number' ? { minimumFractionDigits } : {}),
  }).format(value);
}

function formattedDate(node: FixtureNode) {
  const { date, dateStyle, timeStyle, timeZone, locale } = node.props;
  if (typeof date !== 'string') return;
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/u.test(date);
  return new Intl.DateTimeFormat(typeof locale === 'string' ? locale : undefined, {
    dateStyle: (dateStyle ??
      (timeStyle ? undefined : 'medium')) as Intl.DateTimeFormatOptions['dateStyle'],
    timeStyle: timeStyle as Intl.DateTimeFormatOptions['timeStyle'],
    timeZone: dayOnly ? 'UTC' : typeof timeZone === 'string' ? timeZone : undefined,
  }).format(new Date(date));
}

const textFields = new Set(['ki-input', 'ki-textarea', 'ki-prompt-input', 'ki-number-input']);

function optionText(node: FixtureNode, tag: string, value: string) {
  const option = [...fixtureNodes(node)].find(
    (child) => child.tag === tag && child.props['value'] === value,
  );
  return option?.children.filter((child) => typeof child === 'string').join(' ') ?? value;
}

interface FieldReading {
  readonly label: string;
  readonly value: string;
  readonly editor: boolean;
}

export function readFields(example: TestInstance): FieldReading[] {
  return example.queryAll(visible).flatMap<FieldReading>((host) => {
    const label = host.props['accessibilityLabel'];
    const editor = /(?:TextInput|TextField|TextView)$/u.test(host.type);
    if (editor)
      return [{ label: String(label ?? ''), value: String(host.props['value'] ?? ''), editor }];
    if (
      typeof label !== 'string' ||
      !host.type.endsWith('Text') ||
      !rgbaPaint(StyleSheet.flatten(host.props['style'])?.color)
    )
      return [];
    const value = host.children.filter((child) => typeof child === 'string').join('');
    return [{ label, value, editor }];
  });
}

function verifyField(
  fields: readonly FieldReading[],
  node: FixtureNode,
  value: string,
  report: Report,
) {
  const name = node.props['label'];
  const selectable = node.props['readonly'] === true && Platform.OS === 'android';
  if (
    !fields.some(
      (field) =>
        (field.editor || selectable) &&
        (typeof name !== 'string' || field.label.includes(name)) &&
        field.value === value,
    )
  ) {
    report(`native field value should be “${value}”`);
  }
}

function verifyProgress(host: TestInstance, node: FixtureNode, report: Report) {
  const expected = range(node, 100);
  const pending = node.props['indeterminate'] === true;
  if (
    pending ? host.props['accessibilityValue'] !== undefined : !accessibilityRange(host, expected)
  )
    report(`accessible value should be ${pending ? 'indeterminate' : expected.now}`);
  const circular = node.props['shape'] === 'circular';
  const fraction = pending ? (circular ? 0.25 : linearActivityFraction) : expected.fraction;
  if (circular) {
    const arc = host
      .queryAll(
        (child) =>
          child.type.startsWith('RNSVGCircle') &&
          visible(child) &&
          child.props['strokeDasharray'] != null,
      )
      .at(-1);
    if (!close(visibleDashFraction(arc) ?? (arc ? undefined : 0), fraction))
      report(`visible arc should fill ${fraction * 100}%`);
    return;
  }
  const [fill] = host.queryAll(({ props }) => props['testID'] === 'kimen-progress-fill');
  const width = fill && style(fill).width;
  if (
    !fill ||
    !rgbaPaint(style(fill).backgroundColor) ||
    !close(
      typeof width === 'string' && width.endsWith('%') ? Number.parseFloat(width) : undefined,
      fraction * 100,
    ) ||
    (fraction > 0 && !visible(fill))
  ) {
    report(`visible fill should be ${fraction * 100}% wide`);
  }
}

function verifySlider(example: TestInstance, node: FixtureNode, report: Report) {
  const { min, max } = range(node, 100);
  const step = number(node.props, 'step', 1);
  const ranged = node.props['range'] === true;
  const vertical = node.props['orientation'] === 'vertical';
  const [first, second] = String(node.props['value'] ?? min).split(',');
  const snap = (raw: number) => {
    const position = Math.max(min, Math.min(max, raw));
    const stepped = min + Math.round((position - min) / step) * step;
    return Math.min(max, Math.abs(max - position) <= Math.abs(stepped - position) ? max : stepped);
  };
  const ends = [snap(Number(first)), snap(Number(second ?? max))].sort((a, b) => a - b);
  const values = ranged ? ends : [snap(Number(first))];
  const fraction = (value: number) => (max === min ? 0 : (100 * (value - min)) / (max - min));
  const label = String(node.props['label'] ?? 'Slider');
  const thumbs = example.queryAll(
    (host) =>
      role(host) === 'adjustable' &&
      visible(host) &&
      (ranged
        ? String(host.props['accessibilityLabel']).startsWith(`${label} `)
        : host.props['accessibilityLabel'] === label),
  );
  if (thumbs.length !== values.length) report(`needs ${values.length} visible slider thumbs`);
  const axis = vertical ? 'bottom' : 'start';
  for (const [index, value] of values.entries()) {
    const thumb = thumbs[index];
    if (!thumb) continue;
    const position = fraction(value);
    const reading = thumb.props['accessibilityValue'];
    const lower = index === 1 ? values[0] : min;
    const upper = ranged && index === 0 ? values[1] : max;
    const unit = (value: number | undefined) =>
      value !== undefined &&
      Platform.OS === 'android' &&
      ![min, max, step, ...values].every(Number.isInteger)
        ? value === max
          ? Math.ceil((max - min) / step)
          : Math.round((value - min) / step)
        : value;
    if (
      reading?.now !== unit(value) ||
      reading?.min !== unit(lower) ||
      reading?.max !== unit(upper)
    )
      report(`accessible thumb value should be ${value} within ${lower}–${upper}`);
    if (!close(Number.parseFloat(String(style(thumb)[axis])), position))
      report(`visible thumb should be at ${position}%`);
  }
  const low = fraction(values[0] ?? min);
  const high = fraction(values.at(-1) ?? min);
  const centered = node.props['centered'] === true && !ranged;
  const start = ranged ? low : centered && max !== min ? Math.min(low, 50) : 0;
  const span = (centered && max !== min ? Math.max(high, 50) : high) - start;
  const paintedFill = thumbs[0]?.parent?.queryAll((host) => {
    const paint = style(host);
    const size = paint[vertical ? 'height' : 'width'];
    return (
      paint.position === 'absolute' &&
      typeof size === 'string' &&
      size.endsWith('%') &&
      close(Number.parseFloat(size), span) &&
      close(Number.parseFloat(String(paint[axis])), start) &&
      rgbaPaint(paint.backgroundColor) &&
      (span === 0 || visible(host))
    );
  });
  if (!paintedFill?.length) report(`visible fill should span ${span}% from ${start}%`);
}

function verifyMeter(host: TestInstance, node: FixtureNode, report: Report) {
  const expected = range(node, 100);
  const unit = String(node.props['unit'] ?? '');
  const reading = [format(expected.now, {}), unit].filter(Boolean).join(unit === '%' ? '' : ' ');
  if (!accessibilityRange(host, expected, reading))
    report(`accessible reading should be ${reading}`);
  if (!renderedText(host).includes(reading)) report(`visible reading should be ${reading}`);

  const paths = host.queryAll((child) => child.type.startsWith('RNSVGPath') && visible(child));
  const gauge = node.props['variant'] === 'gauge';
  const arc = paths.find((path) => path.props['strokeDasharray'] != null);
  const fill = paths
    .filter(
      (path) =>
        rgbaPaint(path.props['fill']) &&
        /^M[\d.]+ [\d.]+h[\d.]+V[\d.]+H[\d.]+Z$/u.test(String(path.props['d'])),
    )
    .at(-1);
  const track = host.queryAll((child) => child.type.startsWith('RNSVGSvg')).at(0);
  const length = /h([\d.]+)V/u.exec(String(fill?.props['d']));
  const ratio = gauge
    ? (visibleDashFraction(arc) ?? (arc ? undefined : 0))
    : Number(length?.[1]) / Number(track?.props['vbWidth']);
  if (!close(ratio, expected.fraction))
    report(`visible meter fill should cover ${expected.fraction * 100}%`);
}

function verifyRating(host: TestInstance, node: FixtureNode, report: Report) {
  const expected = range(node, 5);
  const readonly = node.props['readonly'] === true;
  const precision = number(node.props, 'precision', 1);
  const value = readonly ? expected.now : Math.round(expected.now / precision) * precision;
  const score = String(
    node.props[readonly ? 'ratedLabel' : 'scoreLabel'] ??
      (readonly ? 'Rated {value} out of {max}' : '{value} of {max}'),
  )
    .replaceAll('{value}', String(value))
    .replaceAll('{max}', String(expected.max));
  const integerSteps = Platform.OS === 'android' && !Number.isInteger(precision);
  const nativeRange = {
    ...expected,
    now: integerSteps ? Math.round(value / precision) : value,
    max: integerSteps ? Math.ceil(expected.max / precision) : expected.max,
  };
  const imageName = [node.props['label'], score].filter(Boolean).join(', ');
  if (
    readonly
      ? host.props['accessibilityLabel'] !== imageName
      : !accessibilityRange(host, nativeRange) || host.props['accessibilityValue']?.text !== score
  )
    report(`accessible rating should be ${readonly ? imageName : score}`);
  if (!renderedText(host).includes(readonly ? String(value) : score))
    report(`visible score should show ${value}`);
  // A filled half-mark is a painted SVG presented through the native clipped overlay.
  const glyphs = host.queryAll(
    (child) =>
      child.type.startsWith('RNSVGGroup') && rgbaPaint(child.props['fill']) && visible(child),
  );
  const filled = glyphs.reduce((sum, glyph) => {
    for (let ancestor = glyph.parent; ancestor && ancestor !== host; ancestor = ancestor.parent) {
      const paint = style(ancestor);
      if (paint.position === 'absolute' && paint.overflow === 'hidden') return sum + 0.5;
    }
    return sum + 1;
  }, 0);
  if (!close(filled, readonly ? Math.round(value * 2) / 2 : value))
    report(`visible stars should represent ${value}`);
}

export function inspectFixtureValue(
  example: TestInstance,
  fixture: FixtureNode,
  violations: string[],
  fields = readFields(example),
) {
  let checks = 0;
  for (const node of fixtureNodes(fixture)) {
    const report: Report = (part) => {
      const label = typeof node.props['label'] === 'string' ? `${node.props['label']} ` : '';
      violations.push(`value: ${label}${node.tag} ${part}`);
    };
    const label = node.props['label'];
    const value = node.props['value'];
    if (node.tag === 'ki-chart') {
      checks += inspectChart(example, node.props as unknown as KiChartProps, report);
    } else if (node.tag === 'ki-slider') {
      checks += node.props['range'] === true ? 2 : 1;
      verifySlider(example, node, report);
    } else if (textFields.has(node.tag) && typeof value === 'string') {
      checks += 1;
      verifyField(fields, node, value, report);
    } else if (node.tag === 'ki-number-input' && typeof value === 'number') {
      checks += 1;
      verifyField(fields, node, format(value, node.props), report);
    } else if (node.tag === 'ki-select' && typeof value === 'string') {
      checks += 1;
      const displayed = optionText(node, 'ki-option', value);
      const host = example.queryAll(
        (child) =>
          role(child) === 'combobox' &&
          visible(child) &&
          String(child.props['accessibilityLabel']).includes(String(label)),
      )[0];
      if (!host || !renderedText(host).includes(displayed))
        report(`visible selection should be “${displayed}”`);
    } else if (node.tag === 'ki-combobox' && typeof value === 'string') {
      checks += 1;
      verifyField(fields, node, optionText(node, 'ki-option', value), report);
    } else if (node.tag === 'ki-combobox' && Array.isArray(value)) {
      for (const selected of value) {
        checks += 1;
        const displayed = optionText(node, 'ki-option', String(selected));
        if (!renderedText(example).includes(displayed))
          report(`visible selection should include “${displayed}”`);
      }
    } else if (node.tag === 'ki-segmented-control' && typeof value === 'string') {
      checks += 1;
      const selectedLabel = optionText(node, 'ki-segment', value);
      const selected = example.queryAll(
        (host) =>
          role(host) === 'radio' &&
          visible(host) &&
          host.props['accessibilityState']?.checked === true,
      );
      if (!selected.some((host) => renderedText(host).includes(selectedLabel)))
        report(`native radio selection should be “${selectedLabel}”`);
    } else if (node.tag === 'ki-indicator') {
      checks += 1;
      verifyIndicator(example, node, report);
    } else if (node.tag === 'ki-format-number' || node.tag === 'ki-format-date') {
      const reading = node.tag === 'ki-format-number' ? formattedNumber(node) : formattedDate(node);
      checks += 1;
      if (
        reading === undefined ||
        !renderedText(example).includes(reading.replaceAll(/\s+/gu, ' '))
      )
        report(`visible formatted value should be ${reading}`);
    } else if (node.tag === 'ki-progress' || node.tag === 'ki-meter' || node.tag === 'ki-rating') {
      checks += 1;
      const expectedRole =
        node.tag === 'ki-progress'
          ? 'progressbar'
          : node.tag === 'ki-meter'
            ? 'meter'
            : node.props['readonly'] === true
              ? 'image'
              : 'adjustable';
      const [host] = example.queryAll(
        (child) =>
          role(child) === expectedRole &&
          visible(child) &&
          (label === undefined ||
            node.props['readonly'] === true ||
            child.props['accessibilityLabel'] === label),
      );
      if (!host) {
        report(`needs a visible ${expectedRole} host`);
      } else if (node.tag === 'ki-progress') verifyProgress(host, node, report);
      else if (node.tag === 'ki-meter') verifyMeter(host, node, report);
      else verifyRating(host, node, report);
    } else if (
      node.tag === 'ki-counter' &&
      typeof node.props['value'] === 'number' &&
      node.props['value'] >= 1 &&
      node.props['dot'] !== true
    ) {
      const value = node.props['value'];
      const max = number(node.props, 'max', 99);
      const shown = value > max ? `${max}+` : String(value);
      checks += 1;
      if (!renderedText(example).split(/\s+/u).includes(shown))
        report(`visible count should be ${shown}`);
    } else if (node.tag === 'ki-stat' && typeof node.props['value'] === 'number') {
      checks += 1;
      const reading = format(node.props['value'], node.props);
      const host = example.queryAll(
        (child) =>
          role(child) === 'text' &&
          visible(child) &&
          String(child.props['accessibilityLabel']).includes(reading),
      )[0];
      if (!host || !renderedText(host).includes(reading))
        report(`accessible and visible readings should include ${reading}`);
    }
  }
  return checks;
}
