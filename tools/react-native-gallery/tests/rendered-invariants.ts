import { act, fireEvent, within } from '@testing-library/react-native';
import {
  computeAccessibleName,
  isAccessibilityElement,
  isHiddenFromAccessibility,
} from '@testing-library/react-native/dist/helpers/accessibility';
import { jest } from '@jest/globals';
import { I18nManager, StyleSheet, processColor } from 'react-native';
import type { ColorValue, TextStyle, ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';
import glyphWitnesses from '../generated/glyph-witnesses.json';
import { copy } from '../src/copy';
import type { FixtureNode } from '../src/model';
import { fixtureNodes } from '../src/model';
import { layoutOverlay } from './overlay-layout';

const svgShape = /^RNSVG(?:Circle|Ellipse|Line|Path|Polygon|Polyline|Rect|Text)/u;
const svgRoot = /^RNSVGSvg/u;
const inputHost = /(?:TextInput|TextField|TextView)$/u;
const actionRoles = new Set([
  'adjustable',
  'button',
  'checkbox',
  'combobox',
  'dropdownlist',
  'imagebutton',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'search',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'togglebutton',
  'treeitem',
]);
// Data graphics have their own presentation contract. Their text labels still
// count as text. SVG primitives used as controls or decorative icons are glyphs.
const dataGraphic = new Set(['ki-chart', 'ki-meter', 'ki-progress', 'ki-qr']);
const normalized = (text: string) => text.replaceAll(/\s+/gu, ' ').trim();

function ancestry(node: TestInstance) {
  const lineage: TestInstance[] = [];
  for (let next: TestInstance | null = node; next; next = next.parent) lineage.push(next);
  return lineage;
}

function style(node: TestInstance): ViewStyle & TextStyle {
  return StyleSheet.flatten(node.props['style']) ?? {};
}

function hasArea(paint: ViewStyle & TextStyle) {
  return !(
    (paint.width === 0 && !paint.minWidth) ||
    (paint.height === 0 && !paint.minHeight) ||
    paint.maxWidth === 0 ||
    paint.maxHeight === 0 ||
    paint.fontSize === 0
  );
}

function outsideClip(child: ViewStyle, clip: ViewStyle) {
  if (clip.overflow !== 'hidden' || child.position !== 'absolute') return false;
  const inline = child.start ?? child.left;
  const block = child.top;
  return (
    (typeof inline === 'number' && typeof clip.width === 'number' && inline >= clip.width) ||
    (typeof block === 'number' && typeof clip.height === 'number' && block >= clip.height) ||
    (typeof inline === 'number' && typeof child.width === 'number' && inline + child.width <= 0) ||
    (typeof block === 'number' && typeof child.height === 'number' && block + child.height <= 0)
  );
}

export function visible(node: TestInstance) {
  const lineage = ancestry(node);
  return lineage.every((host, index) => {
    const paint = style(host);
    const parent = lineage[index + 1];
    return (
      paint.display !== 'none' &&
      (paint.opacity ?? 1) > 0 &&
      hasArea(paint) &&
      !(parent && outsideClip(paint, style(parent)))
    );
  });
}

function name(node: TestInstance) {
  return normalized(computeAccessibleName(node) ?? '');
}

function role(node: TestInstance): unknown {
  return node.props['role'] ?? node.props['accessibilityRole'];
}

function editable(node: TestInstance) {
  return (
    inputHost.test(node.type) &&
    typeof node.props['onChangeText'] === 'function' &&
    node.props['editable'] !== false &&
    node.props['readOnly'] !== true
  );
}

function control(node: TestInstance) {
  if (isHiddenFromAccessibility(node)) return false;
  return (
    editable(node) ||
    node.props['focusable'] === true ||
    (node.props['screenReaderFocusable'] === true && actionRoles.has(String(role(node)))) ||
    (isAccessibilityElement(node) &&
      (actionRoles.has(String(role(node))) ||
        ['onClick', 'onPress', 'onLongPress', 'onAccessibilityTap'].some(
          (key) => typeof node.props[key] === 'function',
        )))
  );
}

function state(node: TestInstance) {
  return (node.props['accessibilityState'] ?? {}) as {
    disabled?: boolean;
    expanded?: boolean;
    selected?: boolean;
  };
}

function disabled(node: TestInstance) {
  return unavailable(node) || node.props['editable'] === false;
}

function unavailable(node: TestInstance) {
  return (
    node.props['disabled'] === true ||
    state(node).disabled === true ||
    node.props['aria-disabled'] === true
  );
}

function labelsDisabledControl(node: TestInstance) {
  if (
    !textHost(node) ||
    node.props['accessible'] !== false ||
    node.props['importantForAccessibility'] !== 'no'
  )
    return false;
  const label = normalized(textRuns(node));
  return (
    !!label &&
    node.parent?.children.some(
      (sibling) =>
        typeof sibling !== 'string' &&
        ((control(sibling) && unavailable(sibling) && name(sibling).startsWith(label)) ||
          sibling.queryAll(
            (field) =>
              role(field) === 'combobox' &&
              control(field) &&
              unavailable(field) &&
              name(field) === label,
          ).length > 0),
    )
  );
}

type RGBA = readonly [number, number, number, number];
function rgba(value: unknown): RGBA | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return;
  const packed = typeof value === 'number' ? value : processColor(value as ColorValue);
  if (typeof packed !== 'number') return;
  return [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255, (packed >>> 24) / 255];
}

function over([red, green, blue, alpha]: RGBA, background: RGBA): RGBA {
  const channel = (front: number, back: number) => front * alpha + back * (1 - alpha);
  return [
    channel(red, background[0]),
    channel(green, background[1]),
    channel(blue, background[2]),
    1,
  ];
}

function luminance([r, g, b]: RGBA) {
  const linear = (color: number) => {
    const channel = color / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function paintRatio(ink: RGBA, background: RGBA) {
  const a = luminance(over(ink, background)) + 0.05;
  const b = luminance(background) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

function backdrop(lineage: readonly TestInstance[], base: RGBA) {
  return [...lineage].reverse().reduce((back, host) => {
    const fill = rgba(style(host).backgroundColor);
    return fill ? over(fill, back) : back;
  }, base);
}

function svgPaint(lineage: readonly TestInstance[], property: 'fill' | 'stroke'): RGBA | undefined {
  const declared = lineage.find((host) => {
    const keys = host.props['propList'] as readonly string[] | undefined;
    return keys?.includes(property);
  });
  const brush = declared?.props[property] as
    | { type?: number; payload?: unknown }
    | null
    | undefined;
  let ink: RGBA | undefined;
  if (brush?.type === 0) ink = rgba(brush.payload);
  if (brush?.type === 2) {
    const color = lineage.find((host) => host.props['color'] != null);
    ink = rgba(color?.props['color'] ?? 'black');
  }
  if (!declared && property === 'fill') ink = rgba('black');
  if (!ink) return;
  const alphaKey = `${property}Opacity`;
  const alpha = lineage.find(({ props }) => props[alphaKey] !== undefined)?.props[alphaKey];
  return [ink[0], ink[1], ink[2], ink[3] * (typeof alpha === 'number' ? alpha : 1)];
}

function svgSurface(lineage: readonly TestInstance[]) {
  const root = lineage.find((host) => svgRoot.test(host.type));
  if (!root) return {};
  const viewBoxWidth = root.props['vbWidth'];
  const parent = root.parent;
  // The overlay arrow continues the panel fill and its boundary, even when
  // its SVG has a viewBox to accommodate the exposed stroke.
  const callout =
    root.props['testID'] === 'kimen-overlay-arrow' &&
    parent?.props['pointerEvents'] === 'none' &&
    style(parent).position === 'absolute';
  const [canvas] = root.queryAll(
    (host) =>
      host.type.startsWith('RNSVGRect') &&
      Number(host.props['x'] ?? 0) === Number(root.props['minX'] ?? 0) &&
      Number(host.props['y'] ?? 0) === Number(root.props['minY'] ?? 0) &&
      Number(host.props['width']) === Number(viewBoxWidth) &&
      Number(host.props['height']) === Number(root.props['vbHeight']),
  );
  return { canvas, callout };
}

function ownText(node: TestInstance) {
  return node.children.filter((child) => typeof child === 'string').join('');
}

function elementName(node: TestInstance) {
  return name(node) || ownText(node).trim() || String(node.props['d'] ?? role(node) ?? node.type);
}

export function focusTokenColors(tokens: readonly object[]) {
  return new Set(
    tokens.flatMap((group) =>
      Object.entries(group)
        .filter(([name]) => /(?:^|-)focus-(?:ring-color|color|border)$/u.test(name))
        .map(([, value]) => value),
    ),
  );
}

function focusPaint(node: TestInstance, focusColors: ReadonlySet<unknown>, base: RGBA) {
  const lineage = ancestry(node);
  const siblingRings = lineage.flatMap((host) =>
    host.children.filter(
      (child): child is TestInstance =>
        typeof child !== 'string' &&
        child.props['pointerEvents'] === 'none' &&
        style(child).position === 'absolute' &&
        visible(child),
    ),
  );
  const relevant = [...new Set([...lineage, ...node.queryAll(visible), ...siblingRings])];
  const bands = relevant.filter((host) => {
    const paint = style(host);
    return (
      host.props['pointerEvents'] === 'none' &&
      paint.position === 'absolute' &&
      (typeof paint.inset === 'number' ||
        (typeof paint.top === 'number' &&
          paint.top === paint.bottom &&
          paint.top === paint.start &&
          paint.top === paint.end)) &&
      !!paint.borderWidth
    );
  });
  const pairedBands = bands.filter((host) =>
    bands.some((other) => {
      if (host === other || host.parent !== other.parent) return false;
      const first = rgba(style(host).borderColor);
      const second = rgba(style(other).borderColor);
      return first && second && paintRatio(first, second) >= 3;
    }),
  );
  return relevant.flatMap((host) => {
    const paint = style(host);
    if (!paint.outlineWidth && !paint.borderWidth && !Array.isArray(paint.boxShadow)) return [];
    const lineage = ancestry(host);
    const outside = backdrop(lineage.slice(1), base);
    const inside = backdrop(lineage, base);
    const opacity = lineage.reduce((alpha, parent) => alpha * (style(parent).opacity ?? 1), 1);
    const indicator = (
      kind: 'outline' | 'border' | 'shadow',
      color: unknown,
      width: number | undefined,
      surfaces: readonly RGBA[],
      paired = false,
    ) => {
      const ink = rgba(color);
      if (!width || width <= 0 || !ink || (!paired && !focusColors.has(color))) return [];
      const resolved: RGBA = [ink[0], ink[1], ink[2], ink[3] * opacity];
      return [
        {
          host,
          kind,
          color,
          width,
          contrast: Math.max(...surfaces.map((surface) => paintRatio(resolved, surface))),
        },
      ];
    };
    const outlineOffset = paint.outlineOffset ?? 0;
    return [
      ...indicator(
        'outline',
        paint.outlineColor,
        paint.outlineWidth,
        outlineOffset < 0 ? [inside] : outlineOffset > 0 ? [outside] : [outside, inside],
      ),
      ...indicator(
        'border',
        paint.borderColor,
        paint.borderWidth,
        [outside, inside],
        pairedBands.includes(host),
      ),
      ...(Array.isArray(paint.boxShadow)
        ? paint.boxShadow.flatMap(({ color, spreadDistance, inset }) =>
            indicator('shadow', color, spreadDistance, [inset ? inside : outside]),
          )
        : []),
    ];
  });
}

export const checked = {
  states: 0,
  names: 0,
  glyphs: 0,
  namedGlyphs: 0,
  text: 0,
  authored: 0,
  edits: 0,
  values: 0,
  focus: 0,
  targets: 0,
  presentations: 0,
};

// These shapes communicate no additional information: the checkpoint label
// already names the event and the context meter announces and prints its value.
// Keep auditing other glyphs in both components, including their control icons.
function supplementaryShape(host: TestInstance, lineage: readonly TestInstance[], tag: string) {
  const within = (id: string) => lineage.some((node) => node.props['testID'] === id);
  return (
    (tag === 'ki-checkpoint' && host.type === 'RNSVGLine' && within('kimen-checkpoint-rule')) ||
    (tag === 'ki-context-meter' &&
      host.type === 'RNSVGCircle' &&
      within('kimen-context-capacity-ring'))
  );
}

// The composer measures the draft in an absolutely positioned, accessibility-
// hidden mirror. Only the placeholder is painted by the mirror; the editable
// field paints the actual draft. A transparent layer is legitimate only when
// its visible counterpart paints the same content and is also audited.
function composerMirrorPaint(host: TestInstance, lineage: readonly TestInstance[]) {
  const mirrorId = 'kimen-prompt-input-mirror';
  const mirror = lineage.find((node) => node.props['testID'] === mirrorId);
  const field = inputHost.test(host.type);
  const editor = field
    ? host
    : mirror?.parent?.children.find(
        (child): child is TestInstance => typeof child !== 'string' && inputHost.test(child.type),
      );
  const measure =
    mirror ??
    editor?.parent?.children.find(
      (child): child is TestInstance =>
        typeof child !== 'string' && child.props['testID'] === mirrorId,
    );
  if (!editor || !measure || !visible(editor) || !visible(measure)) return false;
  if (!isHiddenFromAccessibility(measure) || measure.props['pointerEvents'] !== 'none')
    return false;
  const fullText = (node: TestInstance): string =>
    node.children.map((child) => (typeof child === 'string' ? child : fullText(child))).join('');
  const value = editor.props['value'];
  if (field && !value) {
    return (
      fullText(measure) === editor.props['placeholder'] &&
      Boolean(nativeTextPaint(ancestry(measure), false)?.[3])
    );
  }
  return Boolean(
    mirror &&
      value &&
      fullText(measure).replace(/\u200b$/u, '') === value &&
      nativeTextPaint(ancestry(editor), true)?.[3],
  );
}

export function inspectRenderedTree(
  example: TestInstance,
  fixture: FixtureNode,
  baseColor: ColorValue,
  violations: string[],
) {
  const elements = example.queryAll(visible);
  checked.presentations += 1;
  const base = rgba(baseColor);
  if (!base) throw new Error('Unresolved gallery base colour');
  const controls = elements.filter(control);
  if (!elements.length) violations.push('output: no visible rendered elements');
  for (const host of controls) {
    checked.names += 1;
    if (!name(host)) violations.push(`name: ${elementName(host)} is unnamed`);
  }
  for (const host of elements) {
    const text = ownText(host);
    const vector = svgShape.test(host.type);
    const vectorText = host.type.startsWith('RNSVGText') && host.props['content'] != null;
    const lineage = ancestry(host);
    if (lineage.some((node) => unavailable(node) || labelsDisabledControl(node))) continue;
    const surface = vector ? svgSurface(lineage) : {};
    const glyph =
      vector &&
      !vectorText &&
      !dataGraphic.has(fixture.tag) &&
      !supplementaryShape(host, lineage, fixture.tag) &&
      !surface.callout &&
      host !== surface.canvas;
    const field = inputHost.test(host.type);
    if (
      !glyph &&
      !vectorText &&
      !text.trim() &&
      !(field && (host.props['value'] || host.props['placeholder']))
    )
      continue;
    let background = backdrop(lineage, base);
    const canvas = surface.canvas && svgPaint(ancestry(surface.canvas), 'fill');
    if (canvas) background = over(canvas, background);
    const alpha = lineage.reduce((value, node) => value * (style(node).opacity ?? 1), 1);
    const inks =
      glyph || vectorText
        ? [
            host.type.startsWith('RNSVGLine') ? undefined : svgPaint(lineage, 'fill'),
            svgPaint(lineage, 'stroke'),
          ]
        : [nativeTextPaint(lineage, field)];
    const threshold = glyph ? 3 : 4.5;
    if (inks.every((ink) => !ink || ink[3] === 0)) {
      if (fixture.tag === 'ki-prompt-input' && !glyph && composerMirrorPaint(host, lineage))
        continue;
      if (glyph) checked.glyphs += 1;
      else checked.text += 1;
      violations.push(`${glyph ? 'glyph' : 'text'}: ${elementName(host)} has no visible paint`);
    }
    for (const ink of inks) {
      if (!ink || ink[3] === 0) continue;
      if (glyph) checked.glyphs += 1;
      else checked.text += 1;
      const ratio = paintRatio([ink[0], ink[1], ink[2], ink[3] * alpha], background);
      if (ratio < threshold)
        violations.push(
          `${glyph ? 'glyph' : 'text'}: ${elementName(host)} ${ratio.toFixed(2)}:1 below ${threshold}:1`,
        );
    }
  }
  return controls;
}

type TargetDimension = 'width' | 'height';

function targetInsets(paint: ViewStyle, dimension: TargetDimension, rtl: boolean) {
  return dimension === 'height'
    ? [paint.top, paint.bottom]
    : [
        paint.start ?? (rtl ? paint.right : paint.left),
        paint.end ?? (rtl ? paint.left : paint.right),
      ];
}

function isRtl(host: TestInstance) {
  const direction = ancestry(host)
    .map((node) => style(node).direction)
    .find((value) => value === 'ltr' || value === 'rtl');
  return direction === undefined ? I18nManager.isRTL : direction === 'rtl';
}

function targetSize(host: TestInstance, dimension: TargetDimension): number {
  const paint = style(host);
  const minimum = dimension === 'width' ? paint.minWidth : paint.minHeight;
  const maximum = dimension === 'width' ? paint.maxWidth : paint.maxHeight;
  const size = paint[dimension];
  const percent = typeof size === 'string' && size.endsWith('%');
  const parent = host.parent;
  const container = parent ? style(parent) : undefined;
  const padding =
    dimension === 'width'
      ? Number(container?.paddingStart ?? container?.paddingHorizontal ?? container?.padding ?? 0) +
        Number(container?.paddingEnd ?? container?.paddingHorizontal ?? container?.padding ?? 0)
      : Number(container?.paddingTop ?? container?.paddingVertical ?? container?.padding ?? 0) +
        Number(container?.paddingBottom ?? container?.paddingVertical ?? container?.padding ?? 0);
  const row = container?.flexDirection === 'row' || container?.flexDirection === 'row-reverse';
  const crossAxis = row ? dimension === 'height' : dimension === 'width';
  const stretched =
    crossAxis && (paint.alignSelf ?? container?.alignItems ?? 'stretch') === 'stretch';
  const [start, end] = targetInsets(paint, dimension, isRtl(host));
  const positioned =
    parent && paint.position === 'absolute' && typeof start === 'number' && typeof end === 'number'
      ? Math.max(0, targetSize(parent, dimension) - start - end)
      : 0;
  const filled = parent && (percent || (stretched && paint.position !== 'absolute'));
  const available = filled ? Math.max(0, targetSize(parent, dimension) - padding) : 0;
  const contents = host.children.reduce((largest, child) => {
    if (typeof child === 'string') return largest;
    const paint = style(child);
    if (paint.position === 'absolute' || paint.display === 'none') return largest;
    const fixed = paint[dimension];
    const minimum = dimension === 'width' ? paint.minWidth : paint.minHeight;
    return Math.max(
      largest,
      typeof fixed === 'number' ? fixed : 0,
      typeof minimum === 'number' ? minimum : 0,
    );
  }, 0);
  const resolvedSize =
    typeof size === 'number'
      ? size
      : percent
        ? (available * Number.parseFloat(size)) / 100
        : Math.max(positioned, available, contents);
  return Math.min(
    Math.max(typeof minimum === 'number' ? minimum : 0, resolvedSize),
    typeof maximum === 'number' ? maximum : Infinity,
  );
}

function visibleTargetSize(host: TestInstance, dimension: TargetDimension) {
  const rtl = isRtl(host);
  const hitSlop = host.props['hitSlop'];
  const edges =
    dimension === 'height' ? ['top', 'bottom'] : rtl ? ['right', 'left'] : ['left', 'right'];
  const [before = 0, after = 0] = edges.map((edge) =>
    typeof hitSlop === 'number' ? hitSlop : Number(hitSlop?.[edge] ?? 0),
  );
  let lower = -before;
  let upper = targetSize(host, dimension) + after;
  for (let child = host; child.parent; child = child.parent) {
    const parent = child.parent;
    const paint = style(parent);
    const clip = paint[dimension] ?? (dimension === 'width' ? paint.maxWidth : paint.maxHeight);
    const current = style(child);
    const [start, end] = targetInsets(current, dimension, rtl);
    const size = targetSize(parent, dimension);
    const offset =
      typeof start === 'number'
        ? start
        : typeof end === 'number'
          ? current.position === 'absolute' && size > 0
            ? size - end - targetSize(child, dimension)
            : -end
          : 0;
    lower += offset;
    upper += offset;
    if ((child === host || paint.overflow === 'hidden') && typeof clip === 'number') {
      lower = Math.max(0, lower);
      upper = Math.min(clip, upper);
    }
  }
  return Math.max(upper - lower, 0);
}

export function inspectTouchTargets(controls: readonly TestInstance[], violations: string[]) {
  for (const host of controls) {
    if (disabled(host) || (!actionRoles.has(String(role(host))) && !editable(host))) continue;
    const width = visibleTargetSize(host, 'width');
    const height = visibleTargetSize(host, 'height');
    checked.targets += 1;
    if (width < 44 || height < 44)
      violations.push(
        `target: ${elementName(host)} resolves to ${width} × ${height} dp; expected at least 44 × 44 dp`,
      );
  }
}

export async function inspectFocus(
  controls: readonly TestInstance[],
  focusColors: ReadonlySet<unknown>,
  violations: string[],
  baseColor: ColorValue = '#ffffff',
) {
  const base = rgba(baseColor);
  if (!base) throw new Error('Unresolved focus audit surface');
  for (const host of controls) {
    if (disabled(host) || role(host) === 'header') continue;
    checked.focus += 1;
    const before = focusPaint(host, focusColors, base);
    await fireEvent(host, 'focus');
    const focused = focusPaint(host, focusColors, base);
    await fireEvent(host, 'blur');
    const blurred = focusPaint(host, focusColors, base);
    const signature = (items: typeof focused) =>
      JSON.stringify(
        items.map(({ kind, color, width, contrast }) => [kind, color, width, contrast]),
      );
    if (
      !focused.some(
        ({ host, kind, color, width, contrast }) =>
          contrast >= 3 &&
          !before.some(
            (item) =>
              item.host === host &&
              item.kind === kind &&
              item.color === color &&
              item.width === width &&
              item.contrast >= 3,
          ),
      )
    )
      violations.push(
        `focus: ${elementName(host)} has no contrasting token-backed focus indicator`,
      );
    if (signature(before) !== signature(blurred))
      violations.push(`focus: ${elementName(host)} keeps focus paint after blur`);
  }
}

function nativeTextPaint(lineage: readonly TestInstance[], field: boolean) {
  const [host] = lineage;
  const color = lineage.map((node) => style(node).color).find((ink) => ink !== undefined);
  const placeholder =
    field && !host?.props['value'] ? host?.props['placeholderTextColor'] : undefined;
  return rgba(placeholder ?? color ?? 'black');
}

function textHost(host: TestInstance) {
  return /^(?:Text|RCTText|RCTVirtualText)$/u.test(host.type);
}

function enoughRoomForText(host: TestInstance, lineage: readonly TestInstance[]) {
  const size = style(host);
  const height = size.lineHeight ?? size.fontSize;
  if (height === undefined) return true;
  return lineage.slice(1).every((parent) => {
    const bounds = style(parent);
    const available = bounds.height ?? bounds.maxHeight;
    return bounds.overflow !== 'hidden' || typeof available !== 'number' || available >= height;
  });
}

function textRuns(host: TestInstance): string {
  const lineage = ancestry(host);
  if (!visible(host) || !nativeTextPaint(lineage, false)?.[3] || !enoughRoomForText(host, lineage))
    return '';
  return host.children
    .map((child) => (typeof child === 'string' ? child : textRuns(child)))
    .join('');
}

export function renderedText(example: TestInstance) {
  return normalized(
    example
      .queryAll(visible)
      .flatMap((host) => {
        const lineage = ancestry(host);
        if (svgShape.test(host.type)) {
          const content = host.props['content'];
          const inks = [svgPaint(lineage, 'fill'), svgPaint(lineage, 'stroke')];
          return typeof content === 'string' && inks.some((ink) => ink && ink[3] > 0)
            ? [content]
            : [];
        }
        const field = inputHost.test(host.type);
        if (!nativeTextPaint(lineage, field)?.[3] || !enoughRoomForText(host, lineage)) return [];
        if (textHost(host) && host.parent && textHost(host.parent)) return [];
        const text = field
          ? host.props['value'] || host.props['placeholder']
          : textHost(host)
            ? textRuns(host)
            : ownText(host);
        return typeof text === 'string' ? [text] : [];
      })
      .join(' '),
  );
}

function authoredText(fixture: FixtureNode): string[] {
  if (fixture.tag === 'ki-code-block')
    return fixture.children.flatMap((child) =>
      typeof child === 'string'
        ? child.split(/\r?\n/u).filter((line) => line.trim())
        : authoredText(child),
    );
  // An icon-only FAB uses its textual child as its accessible name.
  if (fixture.tag === 'ki-fab' && fixture.props['extended'] !== true) return [];
  return (
    fixture.expectedText?.slice() ??
    [...fixture.children, ...Object.values(fixture.slots).flat()]
      .flatMap((child) => (typeof child === 'string' ? [child] : authoredText(child)))
      .filter((text) => Boolean(text.trim()))
  );
}

export function inspectAuthored(
  fixture: FixtureNode,
  renders: readonly string[],
  violations: string[],
) {
  for (const text of new Set(authoredText(fixture))) {
    checked.authored += 1;
    if (!renders.some((output) => output.includes(normalized(text))))
      violations.push(`authored: missing “${normalized(text)}”`);
  }
}

export function inspectNamedGlyphs(
  example: TestInstance,
  fixture: FixtureNode,
  violations: string[],
) {
  const expected = [...fixtureNodes(fixture)].filter(
    (node) =>
      node.tag === 'ki-icon-button' &&
      node.children.some(
        (child) => typeof child !== 'string' && ['ki-icon', 'svg'].includes(child.tag),
      ),
  );
  for (const node of expected) {
    const label = String(node.props['label'] ?? '');
    const buttons = example.queryAll((host) => control(host) && name(host) === label);
    const selected = node.props['selected'] === true || node.props['pressed'] === true;
    const selectedSlot = node.slots['selectedSlot'];
    const content = selected && selectedSlot?.length ? selectedSlot : node.children;
    const glyphs = content
      .flatMap((child) => [...fixtureNodes(child)])
      .filter(({ tag }) => tag === 'ki-icon' || tag === 'svg')
      .map(({ props }) => props['nativeGlyph'] ?? props['name']);
    for (const glyph of glyphs) {
      checked.namedGlyphs += 1;
      const signature =
        typeof glyph === 'string'
          ? glyphWitnesses[glyph as keyof typeof glyphWitnesses]
          : undefined;
      const found = buttons.some(
        (button) =>
          button.queryAll(
            (host) =>
              visible(host) &&
              (signature
                ? svgShape.test(host.type) &&
                  Object.entries(signature).every(
                    ([key, value]) => String(host.props[key]) === value,
                  )
                : svgRoot.test(host.type)),
          ).length > 0,
      );
      if (!found)
        violations.push(
          `authored: ${label} is missing its rendered ${String(glyph ?? 'SVG')} glyph`,
        );
    }
  }
}

export async function exposeContent(example: TestInstance, inspect: () => Promise<void>) {
  const visited = new Set<string>();
  const identity = (node: TestInstance) => `${String(role(node))} ${name(node)}`;
  for (;;) {
    const [action] = example.queryAll(
      (node) =>
        visible(node) &&
        control(node) &&
        !disabled(node) &&
        !visited.has(identity(node)) &&
        (state(node).expanded === false ||
          (node.props['accessibilityActions'] as { name: string }[] | undefined)?.some(
            ({ name }) => name === 'kimen-expand',
          ) ||
          (role(node) === 'button' && name(node) === copy.open) ||
          (role(node) === 'tab' && state(node).selected === false)),
    );
    if (!action) break;
    visited.add(identity(action));
    await fireEvent.press(action);
    await layoutOverlay(example);
    await inspect();
  }
}

export async function inspectConversationActions(
  example: TestInstance,
  inspect: () => Promise<void>,
) {
  const view = within(example);
  for (const action of ['Rename', 'Delete']) {
    await fireEvent.press(view.getByRole('button', { name: 'Options for Release notes' }));
    await layoutOverlay(example);
    await inspect();
    await fireEvent.press(view.getByRole('menuitem', { name: action }));
    await layoutOverlay(example);
    await inspect();
    await fireEvent.press(view.getByRole('button', { name: 'Cancel' }));
    await layoutOverlay(example);
  }
}

export async function inspectEdits(
  example: TestInstance,
  fixture: FixtureNode,
  renders: string[],
  violations: string[],
) {
  // An expanded select's text editor is a typeahead over existing options.
  // Its transient query is not the committed value of the field.
  const selectNames = new Set(
    example
      .queryAll(
        (node) =>
          visible(node) &&
          role(node) === 'combobox' &&
          !inputHost.test(node.type) &&
          state(node).expanded === true,
      )
      .map(name),
  );
  const inputs = example.queryAll(
    (node) =>
      visible(node) &&
      editable(node) &&
      !isHiddenFromAccessibility(node) &&
      (role(node) === 'combobox' || !selectNames.has(name(node))),
  );
  for (const input of inputs) {
    checked.edits += 1;
    const original = String(input.props['value'] ?? '');
    await fireEvent(input, 'focus');
    const combobox = role(input) === 'combobox';
    if (combobox) {
      await layoutOverlay(example);
      renders.push(renderedText(example));
    }
    const editor = combobox
      ? (example
          .queryAll((node) => editable(node) && visible(node) && !isHiddenFromAccessibility(node))
          .at(-1) ?? input)
      : input;
    const focused = String(editor.props['value'] ?? '');
    const keyboard = String(input.props['keyboardType'] ?? input.props['inputMode'] ?? '');
    const hint = String(input.props['placeholder'] ?? '');
    const time = /\d\s*:\s*\d|hh:mm/iu.test(focused + hint);
    const numeric = /numeric|number|decimal/u.test(keyboard);
    const maxLength = Number(input.props['maxLength'] ?? Infinity);
    const choices = [...fixtureNodes(fixture)].flatMap((node) =>
      node.tag === 'ki-option' && node.props['disabled'] !== true
        ? node.children.filter((child) => typeof child === 'string')
        : [],
    );
    const choice = combobox ? choices.find((label) => label !== original) : undefined;
    const custom = combobox && fixture.props['allowCustom'] === true;
    const sample = (
      choice ??
      (fixture.tag === 'ki-select' ? choices[0] : undefined) ??
      (time
        ? '10:24'
        : numeric
          ? '12'
          : keyboard === 'email-address'
            ? 'review@example.com'
            : 'Gallery edit')
    ).slice(0, maxLength);
    await fireEvent.changeText(editor, sample);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(250);
    });
    if (choice || custom) {
      const optionName =
        choice ?? String(fixture.props['addLabel'] ?? 'Add “{text}”').replaceAll('{text}', sample);
      const [option] = example.queryAll(
        (host) => role(host) === 'option' && name(host) === optionName,
      );
      if (option) await fireEvent.press(option);
    }
    const blurred = example.queryAll((host) => host === editor)[0];
    if (blurred) await fireEvent(blurred, 'blur');
    const result = String(blurred?.props['value'] ?? '');
    const units = (value: string) => value.replaceAll(/[^\d.-]/gu, '');
    let kept = result === sample || ((numeric || time) && units(result) === units(sample));
    if (choice || custom) {
      const selected = choice ?? sample;
      const removalName = String(fixture.props['removeLabel'] ?? 'Remove {label}').replaceAll(
        '{label}',
        selected,
      );
      kept =
        example.queryAll(
          (host) =>
            visible(host) &&
            !isHiddenFromAccessibility(host) &&
            (fixture.props['multiple'] === true
              ? role(host) === 'button' && name(host) === removalName
              : role(host) === 'combobox' && host.props['value'] === selected),
        ).length > 0;
    }
    if (!kept) violations.push(`edit: ${elementName(input)} lost “${sample}” on blur`);
  }
}
