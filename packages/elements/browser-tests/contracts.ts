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
export function flatParent(node: Element): Element | null {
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

export function parseColor(value: string): Rgba {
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

export function contrast(a: Rgba, b: Rgba): number {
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
export function paintContrast(foreground: string, background: string, opacity = 1): number {
  const ground = over(parseColor(background), WHITE);
  return contrast(over(parseColor(foreground), ground, opacity), ground);
}

/**
 * Every opaque colour that can sit behind `element`. A gradient fans out into
 * one candidate per colour stop, so text over a gradient is measured against
 * its worst stop instead of being skipped (the case axe reports as
 * `bgGradient` and cannot decide).
 */
function backdrops(element: Element, canvas = WHITE): Rgba[] {
  const layers: { color: Rgba; stops: Rgba[] }[] = [];
  let node: Element | null = element;
  while (node !== null) {
    const style = getComputedStyle(node);
    const stops =
      style.backgroundImage === 'none'
        ? []
        : (style.backgroundImage.match(COLOR_PATTERN) ?? []).map(parseColor);
    const color = parseColor(style.backgroundColor);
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

export function opacityOf(element: Element): number {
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

export function requiredTextContrast(style: CSSStyleDeclaration, scale = 1): number {
  const size = Number.parseFloat(style.fontSize) * scale;
  const weight = Number(style.fontWeight);
  return size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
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
  return {
    kind,
    ratio: Math.min(...ratios),
    required: requiredTextContrast(style),
    text: text.trim().slice(0, 32),
    where: describe(styled),
  };
}

/** Confirm that the reported HTML text has a clear line of sight to its paint. */
export function verifiesHtmlTextContrast(element: Element | undefined): boolean {
  if (!(element instanceof HTMLElement) || !isPainted(element) || isInactive(element)) {
    return false;
  }
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  if (!view) return false;
  const { scrollX, scrollY } = view;
  const restore: (() => void)[] = [];
  try {
    let bounds = element.getBoundingClientRect();
    if (bounds.top >= view.innerHeight || bounds.bottom <= 0) {
      // Contract galleries run below the fold. Measure the reachable text by
      // scrolling the page without opening any component's clipping boundary.
      view.scrollTo({
        left: scrollX,
        top: scrollY + (bounds.top + bounds.bottom - view.innerHeight) / 2,
        behavior: 'instant',
      });
      bounds = element.getBoundingClientRect();
    }
    for (const candidate of deepElements(doc.body)) {
      if (getComputedStyle(candidate).pointerEvents !== 'none' || !isPainted(candidate)) continue;
      const box = candidate.getBoundingClientRect();
      if (
        box.right <= bounds.left ||
        box.left >= bounds.right ||
        box.bottom <= bounds.top ||
        box.top >= bounds.bottom
      ) {
        continue;
      }
      // Hit testing normally omits pointer-transparent paint, including an
      // opaque overlay. Include it without changing layout or paint order.
      const value = candidate.style.getPropertyValue('pointer-events');
      const priority = candidate.style.getPropertyPriority('pointer-events');
      candidate.style.setProperty('pointer-events', 'auto', 'important');
      restore.push(function restorePointerEvents() {
        candidate.style.setProperty('pointer-events', value, priority);
      });
    }

    if (element instanceof HTMLSelectElement && element.matches('[data-ki-select][multiple]')) {
      return verifiesNativeListboxInk(element, bounds, view);
    }

    const range = doc.createRange();
    const pending: Node[] = [element];
    let measured = false;
    for (const node of pending) {
      if (node instanceof Element) {
        if (node instanceof SVGElement) continue;
        const children = node instanceof HTMLSlotElement ? node.assignedNodes() : [];
        pending.push(...(children.length ? children : (node.shadowRoot ?? node).childNodes));
        continue;
      }
      if (!(node instanceof Text) || !node.data.trim()) continue;
      const styled = node.assignedSlot ?? node.parentElement;
      if (!styled || isInactive(styled)) continue;
      const ancestors = new Set<Element>();
      const roots = new Set<Document | ShadowRoot>([doc]);
      const clip = {
        left: Math.max(0, bounds.left),
        top: Math.max(0, bounds.top),
        right: Math.min(view.innerWidth, bounds.right),
        bottom: Math.min(view.innerHeight, bounds.bottom),
      };
      let hidden = false;
      for (let parent: Element | null = styled; parent; parent = flatParent(parent)) {
        ancestors.add(parent);
        const root = parent.getRootNode();
        if (root instanceof ShadowRoot) roots.add(root);
        const paint = getComputedStyle(parent);
        if (paint.clipPath === 'inset(50%)') {
          hidden = true;
          break;
        }
        if (paint.overflowX === 'visible' && paint.overflowY === 'visible') continue;
        const area = parent.getBoundingClientRect();
        if (paint.overflowX !== 'visible') {
          clip.left = Math.max(clip.left, area.left);
          clip.right = Math.min(clip.right, area.right);
        }
        if (paint.overflowY !== 'visible') {
          clip.top = Math.max(clip.top, area.top);
          clip.bottom = Math.min(clip.bottom, area.bottom);
        }
      }
      if (hidden || !ancestors.has(element)) continue;
      const style = getComputedStyle(styled);
      if (style.display !== 'contents' && !isPainted(styled)) continue;
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()];
      for (const line of lines) {
        const left = Math.max(clip.left, line.left);
        const top = Math.max(clip.top, line.top);
        const right = Math.min(clip.right, line.right);
        const bottom = Math.min(clip.bottom, line.bottom);
        if (left >= right || top >= bottom) continue;
        const y = top + (bottom - top) / 2;
        for (const fraction of [0.2, 0.5, 0.8]) {
          const x = left + fraction * (right - left);
          for (const root of roots) {
            if (!hasClearTextStack(root.elementsFromPoint(x, y), ancestors)) return false;
          }
        }
        const { ratio, required } = measure(styled, style.color, node.data, 'text');
        if (ratio < required) return false;
        measured = true;
      }
    }
    return measured;
  } finally {
    for (const restorePointerEvents of restore) restorePointerEvents();
    if (view.scrollX !== scrollX || view.scrollY !== scrollY)
      view.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
  }
}

function hasClearTextStack(stack: Element[], ancestors: ReadonlySet<Element>): boolean {
  let foundTextLayer = false;
  for (const layer of stack) {
    const style = getComputedStyle(layer);
    if (Number(style.opacity) === 0) continue;
    const alpha = alphaOf(style.backgroundColor) * Number(style.opacity);
    if (ancestors.has(layer)) {
      foundTextLayer = true;
      if (alpha > OPAQUE) return true;
    } else if (
      alpha > 0 ||
      style.backgroundImage !== 'none' ||
      style.boxShadow !== 'none' ||
      style.borderStyle !== 'none' ||
      style.outlineStyle !== 'none' ||
      layer.matches('svg, img, video, canvas, iframe, object, input, select, textarea') ||
      [...layer.childNodes].some((node) => node instanceof Text && node.data.trim()) ||
      ['::before', '::after'].some((pseudo) => {
        const content = getComputedStyle(layer, pseudo).content;
        return content !== 'none' && content !== 'normal';
      })
    ) {
      // Transparent layout boxes can be above the ink in the hit stack.
      // Sibling paint on either side of the ink needs its own measurement.
      return false;
    }
  }
  return foundTextLayer;
}

function verifiesNativeListboxInk(
  listbox: HTMLSelectElement,
  bounds: DOMRect,
  view: Window,
): boolean {
  const options = [...listbox.options];
  const active = options.filter((option) => option.label.trim() && !isInactive(option));
  if (!active.length) return false;
  const ancestors = new Set<Element>(options);
  for (let node: Element | null = listbox; node; node = flatParent(node)) ancestors.add(node);
  const left = Math.max(bounds.left, 0);
  const top = Math.max(bounds.top, 0);
  const right = Math.min(bounds.right, view.innerWidth);
  const bottom = Math.min(bounds.bottom, view.innerHeight);
  if (left >= right || top >= bottom) return false;
  for (const x of [0.2, 0.5, 0.8]) {
    for (const y of [0.2, 0.5, 0.8]) {
      const stack = listbox.ownerDocument.elementsFromPoint(
        left + x * (right - left),
        top + y * (bottom - top),
      );
      if (!hasClearTextStack(stack, ancestors)) return false;
    }
  }
  // The platform paints listbox options. DOM text ranges do not describe
  // their glyph geometry, so measure each enabled row's computed paint.
  return active.every((option) => {
    const style = getComputedStyle(option);
    const ink = style.getPropertyValue('-webkit-text-fill-color') || style.color;
    const { ratio, required } = measure(option, ink, option.label, 'text');
    return ratio >= required;
  });
}

export function verifiesNativeSwitchMark(element: Element | undefined): boolean {
  if (!(element instanceof HTMLLabelElement) || !element.matches('[data-ki-choice="switch"]'))
    return false;
  const mark = element.querySelector(
    ':scope > input[type="checkbox"][role="switch"]:checked:enabled + [data-ki-indicator][aria-hidden="true"]',
  );
  if (!mark || !verifiesHtmlTextContrast(element)) return false;
  const thumb = getComputedStyle(mark, '::before');
  const glyph = getComputedStyle(mark, '::after');
  return (
    glyph.content === '""' &&
    glyph.maskImage !== 'none' &&
    paintContrast(glyph.backgroundColor, thumb.backgroundColor) >= 3
  );
}

/** Scene text is painted inside the shadow stage, including the Explainer's stages. */
export function isSceneSvgText(element: Element): boolean {
  if (!(element instanceof SVGTextContentElement) || !element.closest('svg[part="stage"]'))
    return false;
  return isSceneShadow(element.getRootNode());
}

/** SVG labels owned by components with a contrast audit. */
export function isKimenSvgText(element: SVGTextContentElement): boolean {
  const root = element.getRootNode();
  if (!(root instanceof ShadowRoot)) return false;
  if (root.host.localName === 'ki-diagram') return element.closest('svg[part="diagram"]') !== null;
  if (root.host.localName === 'ki-chart')
    return element.closest('[part="plot"] svg[aria-hidden="true"]') !== null;
  return isSceneSvgText(element);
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
  fill?: Rgba | null;
  stroke?: Rgba | null;
  clip?: (point: DOMPoint) => boolean;
}

const CLEAR: Rgba = { a: 0, r: 0, g: 0, b: 0 };

type SvgMeasurementMode = 'component' | 'example';

function svgPaintColor(
  value: string,
  opacity: number,
  mode: SvgMeasurementMode,
  runOpacity = 1,
): Rgba | null {
  if (mode === 'example') {
    if (value === 'none' || opacity * runOpacity === 0) return CLEAR;
    // An unsupported paint in an example leaves the finding unresolved.
    if (!/^(?:rgba?\(|color\(srgb )[\d., /]+\)$/u.test(value)) return null;
  }
  const color = parseColor(value);
  const a = mode === 'example' ? color.a * (opacity * runOpacity) : color.a * opacity * runOpacity;
  return { ...color, a };
}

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
export function hasEmptySceneTextClip(element: SVGElement): boolean {
  const stage = element.ownerSVGElement;
  for (let node: Element | null = element; node && node !== stage; node = node.parentElement) {
    const rect = rectangularClip(node);
    if (rect && (rect.width.baseVal.value === 0 || rect.height.baseVal.value === 0)) return true;
  }
  return false;
}

function exampleSvgPaint(stage: SVGSVGElement) {
  return [
    ...stage.querySelectorAll<SVGGraphicsElement>(
      'path, rect, circle, ellipse, line, polyline, polygon, text, tspan, image, use, foreignObject',
    ),
  ].flatMap((element) => {
    if (
      element.closest('defs, clipPath, mask, pattern, marker, symbol') ||
      !isPainted(element) ||
      hasEmptySceneTextClip(element)
    )
      return [];
    const style = getComputedStyle(element);
    const fill = svgPaintColor(style.fill, Number(style.fillOpacity), 'example');
    const strokePaint = svgPaintColor(style.stroke, Number(style.strokeOpacity), 'example');
    if (element instanceof SVGGeometryElement && fill?.a === 0 && strokePaint?.a === 0) return [];
    const stroke = strokePaint?.a === 0 ? 0 : Number.parseFloat(style.strokeWidth) / 2;
    const matrix = element.getScreenCTM();
    const scaled = matrix && style.vectorEffect !== 'non-scaling-stroke';
    const horizontal = scaled ? stroke * Math.hypot(matrix.a, matrix.c) : stroke;
    const vertical = scaled ? stroke * Math.hypot(matrix.b, matrix.d) : stroke;
    const paddingX = Number.isFinite(horizontal) ? horizontal : Infinity;
    const paddingY = Number.isFinite(vertical) ? vertical : Infinity;
    const box = element.getBoundingClientRect();
    return [
      {
        element,
        left: box.left - paddingX,
        right: box.right + paddingX,
        top: box.top - paddingY,
        bottom: box.bottom + paddingY,
      },
    ];
  });
}

function hasLaterSvgPaint(label: SVGTextContentElement, paint: ReturnType<typeof exampleSvgPaint>) {
  const text = label.getBoundingClientRect();
  return paint.some(({ element, left, right, top, bottom }) => {
    const order = label.compareDocumentPosition(element);
    return (
      Boolean(order & Node.DOCUMENT_POSITION_FOLLOWING) &&
      !(order & Node.DOCUMENT_POSITION_CONTAINED_BY) &&
      left < text.right &&
      right > text.left &&
      top < text.bottom &&
      bottom > text.top
    );
  });
}

function svgPaintFrame(
  stage: SVGSVGElement,
  canvas?: Rgba,
  mode: SvgMeasurementMode = 'component',
) {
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
      paint.fill = svgPaintColor(style.fill, Number(style.fillOpacity), mode);
      paint.stroke = svgPaintColor(style.stroke, Number(style.strokeOpacity), mode);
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
    mode,
    laterPaint: mode === 'example' ? exampleSvgPaint(stage) : [],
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
): readonly [Rgba, Rgba, boolean] | undefined {
  if (layer.order > order || (layer.element instanceof SVGTextElement && layer.order !== order))
    return [CLEAR, CLEAR, false];
  if (layer.clip && !layer.clip(point)) return [CLEAR, CLEAR, false];
  if (layer.order === order) return [halo, composite(ink, halo), true];
  let ground = CLEAR;
  if (layer.element instanceof SVGGeometryElement && layer.matrix) {
    const local = point.matrixTransform(layer.matrix);
    if ((layer.fill === null || layer.fill?.a) && layer.element.isPointInFill(local)) {
      if (layer.fill === null) return undefined;
      ground = layer.fill;
    }
    if ((layer.stroke === null || layer.stroke?.a) && layer.element.isPointInStroke(local)) {
      if (layer.stroke === null) return undefined;
      ground = composite(layer.stroke, ground);
    }
  }
  let foreground = ground;
  let paintedText = false;
  for (const child of layer.children) {
    if (child.order > order) break;
    const sample = sampleSvgText(child, order, point, halo, ink);
    if (!sample) return undefined;
    const [below, painted, hasText] = sample;
    paintedText ||= hasText;
    ground = composite(below, ground, child.opacity);
    foreground = composite(painted, foreground, child.opacity);
  }
  return [ground, foreground, paintedText];
}

export function* svgCharacterBoxes(element: SVGTextContentElement): Iterable<DOMRect> {
  const chars = element.getNumberOfChars();
  for (let index = 0; index < chars; index += 1) yield element.getExtentOfChar(index);
}

/** DOM ranges isolate direct text in a mixed label and return viewport coordinates. */
function* directSvgTextBoxes(text: Text): Iterable<DOMRect> {
  const range = text.ownerDocument.createRange();
  let offset = 0;
  for (const character of text.data) {
    const end = offset + character.length;
    if (character.trim()) {
      range.setStart(text, offset);
      range.setEnd(text, end);
      yield* range.getClientRects();
    }
    offset = end;
  }
}

/** Measure solid glyph ink at visible character extents in the held SVG frame. */
function sceneSvgRatio(
  element: SVGTextContentElement,
  { tree, rows, paints, bounds, mode }: ReturnType<typeof svgPaintFrame>,
  directText?: Text,
): Pick<TextMeasurement, 'ratio' | 'required'> | undefined {
  if (mode === 'example' && opacityOf(element) < 1) return undefined;
  const row = element.closest('text');
  const matrix = element.getScreenCTM();
  const order = row ? rows.get(row) : undefined;
  if (!tree || order === undefined || !matrix) return undefined;
  const style = getComputedStyle(element);
  const runOpacity = element === row ? 1 : Number(style.opacity);
  const ink = svgPaintColor(style.fill, Number(style.fillOpacity), mode, runOpacity);
  const halo =
    style.paintOrder.startsWith('stroke') && Number.parseFloat(style.strokeWidth) > 0
      ? svgPaintColor(style.stroke, Number(style.strokeOpacity), mode, runOpacity)
      : CLEAR;
  if (!ink || !halo || runOpacity === 0) return undefined;
  let minimum: number | undefined;
  const boxes = directText ? directSvgTextBoxes(directText) : svgCharacterBoxes(element);
  for (const box of boxes) {
    if (box.width <= 0 || box.height <= 0) continue;
    for (const x of [0.25, 0.5, 0.75]) {
      const samplePoint = new DOMPoint(box.x + x * box.width, box.y + box.height * 0.55);
      const point = directText ? samplePoint : samplePoint.matrixTransform(matrix);
      if (
        point.x < bounds.left ||
        point.x > bounds.right ||
        point.y < bounds.top ||
        point.y > bounds.bottom
      )
        continue;
      const sample = sampleSvgText(tree, order, point, halo, ink);
      if (!sample) return undefined;
      const [below, painted, hasText] = sample;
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
  return minimum === undefined
    ? undefined
    : {
        ratio: minimum,
        required:
          mode === 'example' ? requiredTextContrast(style, Math.hypot(matrix.c, matrix.d)) : 4.5,
      };
}

interface SvgTextRun {
  element: SVGTextContentElement;
  directText?: Text;
}

export function exampleTextRuns(element: SVGTextContentElement): SvgTextRun[] | undefined {
  const visible = isPainted(element);
  if (!element.children.length) return visible && element.textContent.trim() ? [{ element }] : [];

  const runs: SvgTextRun[] = [];
  for (const node of element.childNodes) {
    if (node instanceof Text && visible && node.data.trim()) {
      runs.push({ element, directText: node });
    } else if (node instanceof SVGTSpanElement) {
      const nested = exampleTextRuns(node);
      if (!nested) return undefined;
      runs.push(...nested);
    } else if (node instanceof Element && node.textContent.trim() && !node.matches('title, desc')) {
      return undefined;
    }
  }
  return runs;
}

function measureTextRuns(
  element: SVGTextContentElement,
  mode: SvgMeasurementMode,
): SvgTextRun[] | undefined {
  if (mode === 'example') return exampleTextRuns(element);
  const spans = [...element.querySelectorAll('tspan')].filter(
    (span) => span.textContent.trim() && isPainted(span),
  );
  return (spans.length ? spans : [element]).map((run) => ({ element: run }));
}

function measureSceneText(
  element: SVGTextContentElement,
  frame: ReturnType<typeof svgPaintFrame>,
): TextMeasurement | undefined {
  if (frame.mode === 'example' && hasLaterSvgPaint(element, frame.laterPaint)) return undefined;
  const runs = measureTextRuns(element, frame.mode);
  if (!runs) return undefined;
  const measurements = runs
    .map(({ element, directText }) => sceneSvgRatio(element, frame, directText))
    .filter((run) => run !== undefined);
  if (!measurements.length || (frame.mode === 'example' && measurements.length !== runs.length))
    return undefined;
  const weakest =
    frame.mode === 'example'
      ? measurements.reduce((minimum, run) =>
          run.ratio / run.required < minimum.ratio / minimum.required ? run : minimum,
        )
      : { ratio: Math.min(...measurements.map(({ ratio }) => ratio)), required: 4.5 };
  return {
    kind: 'text',
    ...weakest,
    text: element.textContent.trim().slice(0, 32),
    where: describe(element),
  };
}

/**
 * Measure multiple labels in a single held frame. Call again after changing
 * the playhead, styles, or geometry.
 */
export function sceneSvgTextMeasurements(
  stage: SVGSVGElement,
  canvas?: Rgba,
): (element: SVGTextContentElement) => TextMeasurement {
  return svgTextMeasurementsForFrame(svgPaintFrame(stage, canvas));
}

/** The examples gate requires measured paint for every visible run. */
export function exampleSvgTextMeasurements(
  stage: SVGSVGElement,
): (element: SVGTextContentElement) => TextMeasurement {
  return svgTextMeasurementsForFrame(svgPaintFrame(stage, undefined, 'example'));
}

function svgTextMeasurementsForFrame(frame: ReturnType<typeof svgPaintFrame>) {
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
  if (
    root instanceof ShadowRoot &&
    root.host.localName === 'ki-chart' &&
    element.matches('.chart-halo, .cell-status, .cell-step') &&
    style.paintOrder.startsWith('stroke') &&
    Number.parseFloat(style.strokeWidth) > 0
  ) {
    ground = style.stroke;
  }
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

/** Measure symbol-only keycaps that axe flags for manual contrast review. */
export function measureKeycapContrast(glyph: HTMLElement | undefined): boolean | undefined {
  const root = glyph?.getRootNode();
  if (!glyph || !(root instanceof ShadowRoot) || root.host.localName !== 'ki-kbd') return undefined;
  const modifier =
    glyph.matches(
      'kbd[part="key"] > span[aria-hidden="true"], kbd[part="key"] > .combined-keys > span',
    ) && /^[⌘⌃⌥⇧↵]$/u.test(glyph.textContent);
  const arrow = glyph.matches('kbd[part="key"]') && /^[↑↓]$/u.test(glyph.textContent);
  if (!modifier && !arrow) return undefined;

  const [ink] = textMeasurements(glyph);
  return ink !== undefined && ink.ratio >= ink.required;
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
