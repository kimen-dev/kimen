// Measurement helpers for the cross-cutting contracts suite.
//
// Everything here reads what a user's browser actually computed — colours,
// boxes, clipping — across the FLAT tree (light DOM, shadow roots and slots),
// so the same assertion holds for all 29 components without knowing their
// internals or their token names.

import { settleFrames } from './visual/fixtures';

interface Rgba {
  a: number;
  b: number;
  g: number;
  r: number;
}

const WHITE: Rgba = { a: 1, b: 255, g: 255, r: 255 };
const COLOR_PATTERN = /rgba?\([^)]*\)|color\(srgb [^)]*\)/gu;
const OPAQUE = 0.995;

/** Every element under `root`, descending into open shadow roots. */
function deepElements(root: Element): HTMLElement[] {
  const found: HTMLElement[] = [];
  const walk = (node: Element): void => {
    found.push(node as HTMLElement);
    for (const child of node.shadowRoot?.children ?? []) {
      walk(child);
    }
    for (let child = node.firstElementChild; child !== null; child = child.nextElementSibling) {
      walk(child);
    }
  };
  walk(root);
  return found;
}

/** The element that paints behind `node`: its slot, its parent or its host. */
function flatParent(node: Element): Element | null {
  const slot = (node as HTMLElement).assignedSlot;
  if (slot !== null) {
    return slot;
  }
  if (node.parentElement !== null) {
    return node.parentElement;
  }
  const root = node.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

function parseColor(value: string): Rgba {
  // A colour computed from color-mix() or relative colour syntax — such as a
  // translucent ramp variant (spec 001 S15) — serializes as color(srgb …),
  // with channels from 0 to 1.
  const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/u.exec(value);
  if (srgb !== null) {
    return {
      a: srgb[4] === undefined ? 1 : Number(srgb[4]),
      b: Number(srgb[3]) * 255,
      g: Number(srgb[2]) * 255,
      r: Number(srgb[1]) * 255,
    };
  }
  const parts = value.match(/[\d.]+/gu);
  if (parts === null || parts.length < 3) {
    return { a: 0, b: 0, g: 0, r: 0 };
  }
  return {
    a: parts[3] === undefined ? 1 : Number(parts[3]),
    b: Number(parts[2]),
    g: Number(parts[1]),
    r: Number(parts[0]),
  };
}

function parseMeasuredSrgb(value: string): Rgba | undefined {
  if (value === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const rgb = /^rgba?\(([^()]*)\)$/u.exec(value)?.[1];
  const channels = rgb ?? /^color\(srgb ([^()]*)\)$/u.exec(value)?.[1];
  if (!channels) return undefined;
  const values = channels
    .trim()
    .split(/[\s,/]+/u)
    .map(Number);
  const [r, g, b, a = 1] = values;
  if (r === undefined || g === undefined || b === undefined || values.length > 4) return undefined;
  const scale = rgb ? 255 : 1;
  const [red, green, blue] = [r / scale, g / scale, b / scale];
  // Allow CSSOM rounding at the gamut boundary. Wide-gamut paint outside
  // sRGB remains unresolved because clamping it would change the measured paint.
  if (![red, green, blue].every((v) => v >= -0.000001 && v <= 1.000001) || !(a >= 0 && a <= 1)) {
    return undefined;
  }
  const channel = (v: number) => Math.min(1, Math.max(0, v)) * 255;
  return { r: channel(red), g: channel(green), b: channel(blue), a };
}

function measuredColor(value: string, doc: Document): Rgba | undefined {
  if (!/^(?:color\(display-p3 |oklch\(|oklab\()/u.test(value)) return parseMeasuredSrgb(value);
  // Let the browser normalise CSS Color 4 and preserve its alpha channel.
  const probe = doc.createElement('span');
  probe.hidden = true;
  probe.style.setProperty('color', `color(from ${value} srgb r g b / alpha)`, 'important');
  if (!probe.style.color) return undefined;
  doc.documentElement.append(probe);
  try {
    return parseMeasuredSrgb(getComputedStyle(probe).color);
  } finally {
    probe.remove();
  }
}

function measuredFlatWash(image: string, doc: Document): Rgba | undefined {
  const stop =
    /^linear-gradient\((?:in (?:srgb|display-p3|oklab|oklch),\s*)?([a-z]+\([^()]+\)|transparent),\s*\1\)$/u.exec(
      image,
    )?.[1];
  return stop ? measuredColor(stop, doc) : undefined;
}

function over(top: Rgba, base: Rgba, opacity = 1): Rgba {
  const alpha = top.a * opacity;
  const mix = (t: number, b: number): number => t * alpha + b * (1 - alpha);
  return { a: 1, b: mix(top.b, base.b), g: mix(top.g, base.g), r: mix(top.r, base.r) };
}

function luminance({ r, g, b }: Rgba): number {
  const channel = (value: number): number => {
    const n = value / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgba, b: Rgba): number {
  const lighter = Math.max(luminance(a), luminance(b));
  const darker = Math.min(luminance(a), luminance(b));
  return (lighter + 0.05) / (darker + 0.05);
}

/** The alpha channel of a computed colour: 0 is fully transparent. */
export function alphaOf(color: string): number {
  return parseColor(color).a;
}

export function hasVisibleShadow(shadows: string): boolean {
  return [...shadows.matchAll(COLOR_PATTERN)].some(([color]) => alphaOf(color) > 0);
}

/**
 * The WCAG contrast ratio between two computed paints: `background` is laid
 * over white when it is translucent, and `foreground` over that.
 */
export function paintContrast(foreground: string, background: string): number {
  const ground = over(parseColor(background), WHITE);
  return contrast(over(parseColor(foreground), ground), ground);
}

/**
 * Every opaque colour that can sit behind `element`. A gradient fans out into
 * one candidate per colour stop, so text over a gradient is measured against
 * its worst stop instead of being skipped (the case axe reports as
 * `bgGradient` and cannot decide).
 */
function backdrops(element: Element, canvas = WHITE, requireFlatPaint = false): Rgba[] {
  const layers: { color: Rgba; stops: Rgba[] }[] = [];
  let node: Element | null = element;
  while (node !== null) {
    const style = getComputedStyle(node);
    let stops: Rgba[] = [];
    if (style.backgroundImage !== 'none') {
      if (requireFlatPaint) {
        const wash = measuredFlatWash(style.backgroundImage, element.ownerDocument);
        if (!wash || style.backgroundBlendMode !== 'normal') return [];
        stops = [wash];
      } else {
        stops = (style.backgroundImage.match(COLOR_PATTERN) ?? []).map(parseColor);
      }
    }
    const color = requireFlatPaint
      ? measuredColor(style.backgroundColor, element.ownerDocument)
      : parseColor(style.backgroundColor);
    if (!color) return [];
    layers.push({ color, stops });
    if (color.a > OPAQUE || (stops.length > 0 && stops.every((stop) => stop.a > OPAQUE))) {
      break;
    }
    node = flatParent(node);
  }
  let candidates: Rgba[] = [canvas];
  for (const layer of layers.reverse()) {
    const next: Rgba[] = [];
    for (const base of candidates) {
      const tinted = layer.color.a > 0 ? over(layer.color, base) : base;
      if (layer.stops.length === 0) {
        next.push(tinted);
      } else {
        next.push(...layer.stops.map((stop) => over(stop, tinted)));
      }
    }
    candidates = next.slice(0, 24);
  }
  return candidates;
}

function isInactive(element: Element): boolean {
  let node: Element | null = element;
  while (node !== null) {
    if (
      node.matches(':disabled') ||
      node.hasAttribute('disabled') ||
      node.getAttribute('aria-disabled') === 'true'
    ) {
      return true;
    }
    node = flatParent(node);
  }
  return false;
}

function isPainted(element: Element): boolean {
  return element.checkVisibility({
    contentVisibilityAuto: true,
    opacityProperty: true,
    visibilityProperty: true,
  });
}

function opacityOf(element: Element): number {
  let opacity = 1;
  let node: Element | null = element;
  while (node !== null) {
    opacity *= Number(getComputedStyle(node).opacity);
    node = flatParent(node);
  }
  return opacity;
}

export interface TextMeasurement {
  kind: 'placeholder' | 'text';
  ratio: number;
  required: number;
  text: string;
  where: string;
}

function describe(element: Element): string {
  const part = element.getAttribute('part');
  const root = element.getRootNode();
  const host = root instanceof ShadowRoot ? `${root.host.localName} » ` : '';
  return `${host}${element.localName}${part === null ? '' : `[part=${part}]`}`;
}

function measure(
  styled: Element,
  color: string,
  text: string,
  kind: TextMeasurement['kind'],
  svgGround?: string,
  canvas?: Rgba,
): TextMeasurement {
  const style = getComputedStyle(styled);
  const foreground = parseColor(color);
  const opacity = opacityOf(styled);
  const ratios = backdrops(styled, canvas).map((backdrop) => {
    const ground = svgGround === undefined ? backdrop : over(parseColor(svgGround), backdrop);
    return contrast(over(foreground, ground, opacity), ground);
  });
  const size = Number.parseFloat(style.fontSize);
  const weight = Number(style.fontWeight);
  const large = size >= 24 || (size >= 18.66 && weight >= 700);
  return {
    kind,
    ratio: Math.min(...ratios),
    required: large ? 3 : 4.5,
    text: text.trim().slice(0, 32),
    where: describe(styled),
  };
}

/** Contrast only when the text and all relevant background paint can be measured. */
export function textPaintContrast(element: HTMLElement, wash?: Element): number | undefined {
  const doc = element.ownerDocument;
  if (wash && !measuredFlatWash(getComputedStyle(wash).backgroundImage, doc)) return undefined;
  const foreground = measuredColor(getComputedStyle(element).color, doc);
  const grounds = backdrops(element, WHITE, true);
  if (!foreground || grounds.length === 0 || opacityOf(element) !== 1) return undefined;
  return Math.min(...grounds.map((ground) => contrast(over(foreground, ground), ground)));
}

function* renderedText(node: Node): Generator<Text> {
  if (node instanceof Text) {
    if (node.data.trim()) yield node;
    return;
  }
  const children =
    node instanceof HTMLSlotElement
      ? node.assignedNodes({ flatten: true })
      : ((node instanceof Element ? node.shadowRoot : null)?.childNodes ?? node.childNodes);
  for (const child of children) yield* renderedText(child);
}

function isTransparentBox(element: Element): boolean {
  const style = getComputedStyle(element);
  if (style.visibility !== 'visible' || Number(style.opacity) === 0) return true;
  // An empty, unpainted box can still show up in the hit-test stack.
  if (
    !element.matches('div, span') ||
    element.childElementCount > 0 ||
    element.textContent.trim() ||
    style.display === 'list-item' ||
    measuredColor(style.backgroundColor, element.ownerDocument)?.a !== 0 ||
    style.backgroundImage !== 'none' ||
    style.borderImageSource !== 'none' ||
    style.boxShadow !== 'none' ||
    style.outlineStyle !== 'none' ||
    style.filter !== 'none' ||
    style.backdropFilter !== 'none'
  )
    return false;
  return (
    [
      style.borderTopWidth,
      style.borderRightWidth,
      style.borderBottomWidth,
      style.borderLeftWidth,
    ].every((width) => Number.parseFloat(width) === 0) &&
    ['::before', '::after'].every((pseudo) =>
      ['none', 'normal'].includes(getComputedStyle(element, pseudo).content),
    )
  );
}

function clearPaintAtPoint(
  element: Element,
  x: number,
  y: number,
  isClear: (node: Element) => boolean,
): boolean {
  // Outside a shadow tree the hit is retargeted to its host. Check that
  // stack as well, so a sibling outside the shadow tree cannot be missed.
  let paint = element;
  for (;;) {
    const root = paint.getRootNode();
    if (!(root instanceof ShadowRoot || root instanceof Document)) return false;
    const stack = root.elementsFromPoint(x, y);
    const index = stack.indexOf(paint);
    if (index < 0 || !stack.slice(0, index).every(isClear)) return false;
    if (root instanceof Document) return true;
    paint = root.host;
  }
}

/** Verify the text's paint and hit stacks when axe cannot name the tooltip obscurer. */
export function hasUnobscuredTextContrast(
  element: HTMLElement,
  hiddenBubble: Element,
  reportedObscurers: readonly (Element | undefined)[],
): boolean {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  if (!view) return false;
  const checked = new Map<Element, boolean>([[hiddenBubble, true]]);
  const isClear = (node: Element): boolean => {
    const clear = checked.get(node) ?? isTransparentBox(node);
    checked.set(node, clear);
    return clear;
  };
  if (!reportedObscurers.every((node) => node && isClear(node))) return false;

  const range = doc.createRange();
  let samples = 0;
  for (const text of renderedText(element)) {
    const owner = text.assignedSlot?.parentElement ?? text.parentElement;
    if (!(owner instanceof HTMLElement)) return false;
    if (!isPainted(owner)) continue;
    range.selectNodeContents(text);
    for (const rect of range.getClientRects()) {
      if (!rect.width || !rect.height) continue;
      if ((textPaintContrast(owner) ?? 0) < 4.5) return false;
      if (
        rect.left < 0 ||
        rect.top < 0 ||
        rect.right > view.innerWidth ||
        rect.bottom > view.innerHeight
      )
        return false;
      // Sample each device-pixel-sized cell in the text rectangles. Oversize
      // or clipped text stays unresolved rather than passing on partial data.
      const columns = Math.ceil(rect.width * view.devicePixelRatio);
      const rows = Math.ceil(rect.height * view.devicePixelRatio);
      samples += columns * rows;
      if (samples > 16384) return false;
      for (let row = 0; row < rows; row += 1) {
        const y = rect.top + ((row + 0.5) * rect.height) / rows;
        for (let column = 0; column < columns; column += 1) {
          const x = rect.left + ((column + 0.5) * rect.width) / columns;
          if (!clearPaintAtPoint(owner, x, y, isClear)) return false;
        }
      }
    }
  }
  return samples > 0;
}

/** Scene text is painted inside the shadow stage, including the Explainer's stages. */
export function isSceneSvgText(element: Element): boolean {
  if (!(element instanceof SVGTextContentElement) || !element.closest('svg[part="stage"]'))
    return false;
  return isSceneShadow(element.getRootNode());
}

function isSceneShadow(root: Node): root is ShadowRoot {
  return (
    root instanceof ShadowRoot &&
    (root.host.localName.startsWith('ki-scene-') || root.host.localName === 'ki-explainer')
  );
}

/** Verify a flat caption even when axe sees different stacks for its wrapped lines. */
export function sceneCaptionMeasurement(caption: HTMLElement): TextMeasurement | undefined {
  const root = caption.getRootNode();
  const view = caption.ownerDocument.defaultView;
  if (
    !isSceneShadow(root) ||
    !view ||
    !caption.matches('.scene-layers + [part="caption"][aria-live="polite"]') ||
    caption.childNodes.length !== 1 ||
    !(caption.firstChild instanceof Text)
  )
    return undefined;
  const range = caption.ownerDocument.createRange();
  range.selectNodeContents(caption);
  const lines = [...range.getClientRects()];
  const bounds = caption.getBoundingClientRect();
  if (
    !lines.length ||
    lines.some((line) => {
      if (
        line.left < bounds.left ||
        line.right > bounds.right ||
        line.top < bounds.top ||
        line.bottom > bounds.bottom
      )
        return true;
      const top = Math.max(0, line.top);
      const bottom = Math.min(view.innerHeight, line.bottom);
      const left = Math.max(0, line.left);
      const right = Math.min(view.innerWidth, line.right);
      // Scrolling can bring other lines into view. Check overlap where the
      // caption currently intersects the viewport.
      if (top >= bottom || left >= right) return false;
      const y = (top + bottom) / 2;
      return [0.25, 0.5, 0.75].some((fraction) => {
        const x = left + fraction * (right - left);
        return (
          caption.ownerDocument.elementFromPoint(x, y) !== root.host ||
          root.elementFromPoint(x, y) !== caption
        );
      });
    })
  )
    return undefined;
  return textMeasurements(caption)[0];
}

interface SvgPaint {
  element: SVGElement;
  order: number;
  opacity: number;
  children: SvgPaint[];
  matrix?: DOMMatrix;
  fill?: Rgba;
  stroke?: Rgba;
  clip?: (point: DOMPoint) => boolean;
}

const CLEAR: Rgba = { a: 0, r: 0, g: 0, b: 0 };

function composite(ink: Rgba, ground: Rgba, opacity = 1): Rgba {
  const cover = ink.a * opacity;
  const remainder = ground.a * (1 - cover);
  const a = cover + remainder;
  if (a === 0) return CLEAR;
  const blend = (front: number, back: number) => (front * cover + back * remainder) / a;
  return { a, r: blend(ink.r, ground.r), g: blend(ink.g, ground.g), b: blend(ink.b, ground.b) };
}

function rectangularClip(element: Element, value = getComputedStyle(element).clipPath) {
  const id = /url\(["']?(?:[^#]*#)([^"')]+)["']?\)/u.exec(value)?.[1];
  const root = element.getRootNode();
  if (!id || !(root instanceof Document || root instanceof ShadowRoot)) return undefined;
  const path = root.getElementById(id);
  const rect = path?.firstElementChild;
  return path?.localName === 'clipPath' &&
    path.children.length === 1 &&
    rect instanceof SVGRectElement
    ? rect
    : undefined;
}

/** A zero-sized reveal covers no pixels, even if axe reports its text. */
export function hasEmptySceneTextClip(element: SVGTextContentElement): boolean {
  const stage = element.ownerSVGElement;
  for (let node: Element | null = element; node && node !== stage; node = node.parentElement) {
    const rect = rectangularClip(node);
    if (rect && (rect.width.baseVal.value === 0 || rect.height.baseVal.value === 0)) return true;
  }
  return false;
}

function svgPaintFrame(stage: SVGSVGElement, canvas?: Rgba) {
  const rows = new Map<SVGTextElement, number>();
  let order = 0;
  const walk = (element: SVGElement): SvgPaint | undefined => {
    if (
      element.matches('defs, marker, clipPath, mask, pattern, symbol, title, desc, foreignObject')
    )
      return undefined;
    const style = getComputedStyle(element);
    const opacity = Number(style.opacity);
    if (style.display === 'none' || style.visibility !== 'visible' || opacity === 0)
      return undefined;

    const paint: SvgPaint = { element, order: order++, opacity, children: [] };
    const clip = rectangularClip(element, style.clipPath);
    const matrix =
      clip && element instanceof SVGGraphicsElement && element.getScreenCTM()?.inverse();
    if (clip && matrix) {
      const left = clip.x.baseVal.value;
      const top = clip.y.baseVal.value;
      const right = left + clip.width.baseVal.value;
      const bottom = top + clip.height.baseVal.value;
      paint.clip = (point) => {
        const { x, y } = point.matrixTransform(matrix);
        return right > left && bottom > top && x >= left && x <= right && y >= top && y <= bottom;
      };
    }
    if (element instanceof SVGTextElement) {
      // The target contributes only its selected run. Its halo is composited below the glyph.
      rows.set(element, paint.order);
      return paint;
    }
    if (element instanceof SVGGeometryElement) {
      const matrix = element.getScreenCTM()?.inverse();
      if (!matrix) return undefined;
      paint.matrix = matrix;
      const fill = parseColor(style.fill);
      const stroke = parseColor(style.stroke);
      paint.fill = { ...fill, a: fill.a * Number(style.fillOpacity) };
      paint.stroke = { ...stroke, a: stroke.a * Number(style.strokeOpacity) };
    }
    for (const child of element.children) {
      if (!(child instanceof SVGElement)) continue;
      const layer = walk(child);
      if (layer) paint.children.push(layer);
    }
    return paint;
  };
  return {
    tree: walk(stage),
    rows,
    paints: backdrops(stage, canvas),
    bounds: stage.getBoundingClientRect(),
  };
}

function sampleSvgText(
  layer: SvgPaint,
  order: number,
  point: DOMPoint,
  halo: Rgba,
  ink: Rgba,
): readonly [Rgba, Rgba, boolean] {
  if (layer.order > order || (layer.element instanceof SVGTextElement && layer.order !== order))
    return [CLEAR, CLEAR, false];
  if (layer.clip && !layer.clip(point)) return [CLEAR, CLEAR, false];
  if (layer.order === order) return [halo, composite(ink, halo), true];
  let ground = CLEAR;
  if (layer.element instanceof SVGGeometryElement && layer.matrix) {
    const local = point.matrixTransform(layer.matrix);
    if (layer.fill?.a && layer.element.isPointInFill(local)) {
      ground = layer.fill;
    }
    if (layer.stroke?.a && layer.element.isPointInStroke(local)) {
      ground = composite(layer.stroke, ground);
    }
  }
  let foreground = ground;
  let paintedText = false;
  for (const child of layer.children) {
    if (child.order > order) break;
    const [below, painted, hasText] = sampleSvgText(child, order, point, halo, ink);
    paintedText ||= hasText;
    ground = composite(below, ground, child.opacity);
    foreground = composite(painted, foreground, child.opacity);
  }
  return [ground, foreground, paintedText];
}

/** Measure solid glyph ink at visible character extents in the held SVG frame. */
function sceneSvgRatio(
  element: SVGTextContentElement,
  { tree, rows, paints, bounds }: ReturnType<typeof svgPaintFrame>,
): number | undefined {
  const row = element.closest('text');
  const matrix = element.getScreenCTM();
  const order = row ? rows.get(row) : undefined;
  if (!tree || order === undefined || !matrix) return undefined;
  const style = getComputedStyle(element);
  const runOpacity = element === row ? 1 : Number(style.opacity);
  const fill = parseColor(style.fill);
  const ink = { ...fill, a: fill.a * Number(style.fillOpacity) * runOpacity };
  const stroke = parseColor(style.stroke);
  const halo =
    style.paintOrder.startsWith('stroke') && Number.parseFloat(style.strokeWidth) > 0
      ? { ...stroke, a: stroke.a * Number(style.strokeOpacity) * runOpacity }
      : CLEAR;
  if (runOpacity === 0) return undefined;
  let minimum: number | undefined;
  const chars = element.getNumberOfChars();
  for (let index = 0; index < chars; index += 1) {
    const box = element.getExtentOfChar(index);
    if (box.width <= 0 || box.height <= 0) continue;
    for (const x of [0.25, 0.5, 0.75]) {
      const point = new DOMPoint(box.x + x * box.width, box.y + box.height * 0.55).matrixTransform(
        matrix,
      );
      if (
        point.x < bounds.left ||
        point.x > bounds.right ||
        point.y < bounds.top ||
        point.y > bounds.bottom
      )
        continue;
      const [below, painted, hasText] = sampleSvgText(tree, order, point, halo, ink);
      if (!hasText) continue;
      for (const surface of paints) {
        const ratio = contrast(
          over(painted, surface, tree.opacity),
          over(below, surface, tree.opacity),
        );
        minimum = Math.min(minimum ?? ratio, ratio);
      }
    }
  }
  return minimum;
}

function measureSceneText(
  element: SVGTextContentElement,
  frame: ReturnType<typeof svgPaintFrame>,
): TextMeasurement | undefined {
  const spans = [...element.querySelectorAll('tspan')].filter(
    (span) => span.textContent.trim() && isPainted(span),
  );
  const ratios = (spans.length ? spans : [element])
    .map((run) => sceneSvgRatio(run, frame))
    .filter((ratio) => ratio !== undefined);
  if (!ratios.length) return undefined;
  return {
    kind: 'text',
    ratio: Math.min(...ratios),
    required: 4.5,
    text: element.textContent.trim().slice(0, 32),
    where: describe(element),
  };
}

/**
 * Measure multiple labels in a single held frame. Call again after changing
 * the playhead, styles, or geometry.
 */
export function sceneSvgTextMeasurements(stage: SVGSVGElement, canvas?: Rgba) {
  const frame = svgPaintFrame(stage, canvas);
  return (element: SVGTextContentElement): TextMeasurement =>
    measureSceneText(element, frame) ?? {
      kind: 'text',
      text: element.textContent.trim().slice(0, 32),
      where: describe(element),
      ratio: 1,
      required: 4.5,
    };
}

/** SVG text gets its visible ink from fill, independently of CSS color. */
export function svgTextMeasurement(element: SVGTextContentElement, canvas?: Rgba): TextMeasurement {
  if (isSceneSvgText(element) && element.ownerSVGElement)
    return sceneSvgTextMeasurements(element.ownerSVGElement, canvas)(element);
  const style = getComputedStyle(element);
  let ground: string | undefined;
  const root = element.getRootNode();
  if (root instanceof ShadowRoot && root.host.localName === 'ki-diagram') {
    const shape = element.parentElement?.querySelector(':scope > :is(rect, polygon, circle)');
    if (element.matches('.node-label') && shape) ground = getComputedStyle(shape).fill;
    if (element.matches('.edge-label') && Number.parseFloat(style.strokeWidth) > 0) {
      ground = style.stroke;
    }
  }
  return measure(element, style.fill, element.textContent, 'text', ground, canvas);
}

/**
 * Contrast of every painted, active text run under `root` — slotted text is
 * styled by its slot, placeholders by `::placeholder` — WCAG 1.4.3. Text
 * inside `exclude` (controls the user agent paints) is not measured.
 */
export function textMeasurements(
  root: Element,
  { exclude = [] }: { exclude?: readonly Element[] } = {},
): TextMeasurement[] {
  const measurements: TextMeasurement[] = [];
  const seen = new Set<Element>();
  const frames = new Map<SVGSVGElement, ReturnType<typeof svgPaintFrame>>();
  const excluded = (styled: Element): boolean => exclude.some((skip) => skip.contains(styled));
  for (const element of deepElements(root)) {
    if (isSceneSvgText(element)) {
      if (
        element instanceof SVGTextElement &&
        element.ownerSVGElement &&
        element.textContent.trim() &&
        !excluded(element) &&
        !isInactive(element) &&
        isPainted(element)
      ) {
        const svg = element.ownerSVGElement;
        const frame = frames.get(svg) ?? svgPaintFrame(svg);
        frames.set(svg, frame);
        const measurement = measureSceneText(element, frame);
        if (measurement) measurements.push(measurement);
      }
      continue;
    }
    for (const node of element.childNodes) {
      if (!(node instanceof Text) || node.data.trim() === '') {
        continue;
      }
      const styled = node.assignedSlot ?? element;
      if (seen.has(styled) || excluded(styled) || isInactive(styled) || !isPainted(styled)) {
        continue;
      }
      seen.add(styled);
      measurements.push(
        styled instanceof SVGTextElement
          ? svgTextMeasurement(styled)
          : measure(styled, getComputedStyle(styled).color, node.data, 'text'),
      );
    }
    if (
      (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
      element.placeholder !== '' &&
      element.value === '' &&
      !isInactive(element) &&
      isPainted(element)
    ) {
      const color = getComputedStyle(element, '::placeholder').color;
      measurements.push(measure(element, color, element.placeholder, 'placeholder'));
    }
  }
  return measurements;
}

/**
 * What a theme or scheme change can alter: every node's box and paint.
 *
 * A node that generates no box paints nothing. It is recorded as unrendered,
 * and its computed style is not read. This covers the fallback content of a
 * slot that has assigned nodes, a light-DOM child that no slot takes, a slot
 * (display: contents), and anything inside a closed popover. WebKit does not
 * restyle those nodes when an inherited value changes: getComputedStyle()
 * keeps returning the style they had before the change. Nothing on screen is
 * stale: once such a node renders after a live switch, it paints exactly as
 * in a fresh mount. Whether a node renders must still match.
 */
export async function fingerprint(root: Element): Promise<string[]> {
  const elements = deepElements(root);
  // Activity indicators can keep moving in reduced motion. Compare them
  // at one phase so a rotating square does not look like stale geometry.
  const cycles = elements
    .flatMap((element) => element.getAnimations())
    .filter((motion) => motion.effect?.getTiming().iterations === Infinity)
    .map((motion) => ({
      motion,
      time: motion.currentTime,
      running: motion.playState === 'running',
    }));
  if (cycles.length === 0) return elements.map(fingerprintElement);

  try {
    for (const { motion } of cycles) motion.pause();
    await Promise.all(cycles.map(({ motion }) => motion.ready));
    for (const { motion } of cycles) motion.currentTime = 0;
    // Let WebKit apply the fixed transform before reading the bounding box.
    await settleFrames(2);
    return elements.map(fingerprintElement);
  } finally {
    for (const { motion, time, running } of cycles) {
      if (time !== null) motion.currentTime = time;
      if (running) motion.play();
    }
  }
}

function fingerprintElement(element: Element): string {
  if (!element.checkVisibility()) {
    return `${element.localName} | unrendered`;
  }
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  const half = (value: number): number => Math.round(value * 2) / 2;
  return [
    element.localName,
    half(box.x),
    half(box.y),
    half(box.width),
    half(box.height),
    style.color,
    style.backgroundColor,
    style.backgroundImage,
    style.borderTopColor,
    style.borderBottomColor,
    style.borderTopWidth,
    style.boxShadow,
    style.outlineColor,
    style.fill,
    style.stroke,
    style.opacity,
    style.borderTopLeftRadius,
    style.fontFamily,
    style.fontSize,
    style.fontWeight,
    style.lineHeight,
  ].join(' | ');
}

/** The first few nodes whose fingerprint differs, for a readable failure. */
export function fingerprintDifferences(expected: string[], actual: string[]): string[] {
  const differences: string[] = [];
  if (expected.length !== actual.length) {
    differences.push(`node count ${String(expected.length)} → ${String(actual.length)}`);
  }
  for (let index = 0; index < Math.min(expected.length, actual.length); index += 1) {
    if (expected[index] !== actual[index] && differences.length < 3) {
      differences.push(`${expected[index] ?? ''}  ≠  ${actual[index] ?? ''}`);
    }
  }
  return differences;
}

/** Text-bearing boxes that hide part of their own content (WCAG 1.4.12). */
export function clippedText(root: Element): string[] {
  const clipped = new Set<string>();
  for (const element of deepElements(root)) {
    const hasText = [...element.childNodes].some(
      (node) => node instanceof Text && node.data.trim() !== '',
    );
    if (!hasText || !isPainted(element)) {
      continue;
    }
    let node: Element | null = element;
    for (let hop = 0; node !== null && hop < 5; hop += 1) {
      const style = getComputedStyle(node);
      const clipsInline = style.overflowX === 'hidden' || style.overflowX === 'clip';
      const clipsBlock = style.overflowY === 'hidden' || style.overflowY === 'clip';
      if (
        (clipsInline && node.scrollWidth > node.clientWidth + 1) ||
        (clipsBlock && node.scrollHeight > node.clientHeight + 1)
      ) {
        clipped.add(describe(node));
        break;
      }
      node = flatParent(node);
    }
  }
  return [...clipped];
}

/**
 * Applies the WCAG 1.4.12 text-spacing overrides to the document and to every
 * shadow root under `root`; returns the undo.
 */
export function applyTextSpacing(root: Element): () => void {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(
    '*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}' +
      'p{margin-block-end:2em !important}',
  );
  const roots: (Document | ShadowRoot)[] = [document];
  for (const element of deepElements(root)) {
    if (element.shadowRoot !== null) {
      roots.push(element.shadowRoot);
    }
  }
  for (const scope of roots) {
    scope.adoptedStyleSheets = [...scope.adoptedStyleSheets, sheet];
  }
  return () => {
    for (const scope of roots) {
      scope.adoptedStyleSheets = scope.adoptedStyleSheets.filter((adopted) => adopted !== sheet);
    }
  };
}
