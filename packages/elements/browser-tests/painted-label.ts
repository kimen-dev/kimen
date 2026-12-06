import { exampleTextRuns, requiredTextContrast } from './contracts';
import { contrast } from './modes';

import type { CapturePaint, PaintClip } from './doc-example-command';

const svgNamespace = 'http://www.w3.org/2000/svg';
const typography = [
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'font-stretch',
  'font-kerning',
  'font-feature-settings',
  'font-variation-settings',
  'font-optical-sizing',
  'letter-spacing',
  'word-spacing',
  'white-space',
  'direction',
  'unicode-bidi',
  'writing-mode',
  'text-anchor',
  'dominant-baseline',
  'alignment-baseline',
  'text-transform',
];

function svgReference(
  label: SVGTextElement,
  matrix: DOMMatrix,
  visible: SVGTextContentElement,
): SVGSVGElement {
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('width', String(window.innerWidth));
  svg.setAttribute('height', String(window.innerHeight));
  const cloned = label.cloneNode(true) as SVGTextElement;
  const originalRuns = [label, ...label.querySelectorAll('tspan')];
  const clonedRuns = [cloned, ...cloned.querySelectorAll('tspan')];
  for (const [index, run] of originalRuns.entries()) {
    const copy = clonedRuns[index];
    if (!copy) continue;
    copy.removeAttribute('id');
    const style = getComputedStyle(run);
    for (const name of typography) copy.style.setProperty(name, style.getPropertyValue(name));
    copy.style.setProperty('fill', 'black', 'important');
    copy.style.setProperty('fill-opacity', run === visible ? '1' : '0', 'important');
    copy.style.setProperty('stroke', 'none', 'important');
  }
  cloned.removeAttribute('transform');
  cloned.style.removeProperty('transform');
  const group = document.createElementNS(svgNamespace, 'g');
  group.setAttribute('transform', matrix.toString());
  group.append(cloned);
  svg.append(group);
  return svg;
}

function htmlReference(label: HTMLElement): HTMLElement {
  const clone = document.createElement(label.localName);
  const style = getComputedStyle(label);
  for (const name of Array.from(style)) clone.style.setProperty(name, style.getPropertyValue(name));
  const bounds = label.getBoundingClientRect();
  Object.assign(clone.style, {
    position: 'absolute',
    inset: 'auto',
    left: `${String(bounds.left)}px`,
    top: `${String(bounds.top)}px`,
    width: `${String(bounds.width)}px`,
    height: `${String(bounds.height)}px`,
    boxSizing: 'border-box',
    margin: '0',
    transform: 'none',
    background: 'white',
    color: 'black',
    outline: 'none',
    boxShadow: 'none',
    textShadow: 'none',
    webkitTextFillColor: 'black',
    opacity: '1',
  });
  for (const node of label.childNodes) {
    if (node instanceof Text) clone.append(node.cloneNode());
    if (node instanceof Element) {
      const slot = document.createElement('span');
      const rect = node.getBoundingClientRect();
      Object.assign(slot.style, {
        flex: 'none',
        width: `${String(rect.width)}px`,
        height: `${String(rect.height)}px`,
      });
      clone.append(slot);
    }
  }
  return clone;
}

function roundedClip(bounds: DOMRect, viewport: DOMRect): PaintClip | undefined {
  const x = Math.max(0, Math.floor(Math.max(bounds.left, viewport.left)));
  const y = Math.max(0, Math.floor(Math.max(bounds.top, viewport.top)));
  const right = Math.min(window.innerWidth, Math.ceil(Math.min(bounds.right, viewport.right)));
  const bottom = Math.min(window.innerHeight, Math.ceil(Math.min(bounds.bottom, viewport.bottom)));
  if (right <= x || bottom <= y) return undefined;
  return { x, y, width: right - x, height: bottom - y };
}

async function pixels(capture: CapturePaint, clip: PaintClip): Promise<ImageData> {
  const image = new Image();
  image.src = `data:image/png;base64,${await capture(clip)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to decode the label screenshot');
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

async function suppressInk(label: SVGTextElement | HTMLElement, capture: () => Promise<ImageData>) {
  const svg = label instanceof SVGTextElement;
  const properties = svg ? ['fill-opacity'] : ['color', '-webkit-text-fill-color'];
  const targets = svg ? [label, ...label.querySelectorAll('tspan')] : [label];
  const originals = targets.flatMap(({ style }) =>
    properties.map((name) => ({
      style,
      name,
      value: style.getPropertyValue(name),
      priority: style.getPropertyPriority(name),
    })),
  );
  for (const { style, name } of originals)
    style.setProperty(name, svg ? '0' : 'transparent', 'important');
  try {
    return await capture();
  } finally {
    for (const { style, name, value, priority } of originals)
      style.setProperty(name, value, priority);
  }
}

async function referenceMask(reference: Element, capture: () => Promise<ImageData>) {
  const layer = document.createElement('div');
  layer.popover = 'manual';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'all:initial;position:fixed;inset:0;width:100%;height:100%;padding:0;margin:0;border:0;background:white;pointer-events:none;overflow:hidden';
  layer.append(reference);
  document.body.append(layer);
  try {
    layer.showPopover();
    return await capture();
  } finally {
    layer.remove();
  }
}

function matchesInk(painted: ImageData, background: ImageData, mask: ImageData, required: number) {
  const { width, height, data } = mask;
  if ([painted, background].some((image) => image.width !== width || image.height !== height))
    return false;
  const read = ({ data }: ImageData, index: number) => ({
    r: data[index] ?? 0,
    g: data[index + 1] ?? 0,
    b: data[index + 2] ?? 0,
    a: 1,
  });
  const ratio = (index: number, coverage: number) => {
    const observed = read(painted, index);
    const ground = read(background, index);
    // The mask tells us how much of the pixel the glyph occupied. Remove
    // edge antialiasing while keeping any darkening or lightening from covers.
    const ink = (front: number, back: number) =>
      Math.min(255, Math.max(0, back + (front - back) / coverage));
    return contrast(
      {
        r: ink(observed.r, ground.r),
        g: ink(observed.g, ground.g),
        b: ink(observed.b, ground.b),
        a: 1,
      },
      ground,
    );
  };
  let core = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = 4 * (y * width + x);
      if (
        (data[index] ?? 255) > 48 ||
        (data[index + 1] ?? 255) > 48 ||
        (data[index + 2] ?? 255) > 48
      )
        continue;
      const stencil = read(mask, index);
      const coverage = 1 - (stencil.r + stencil.g + stencil.b) / 765;
      core += 1;
      // Allow one CSS pixel for antialiasing and fractional alignment of the
      // reference. Every interior glyph region still needs visible ink.
      let visible = false;
      for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row += 1) {
        for (let col = Math.max(0, x - 1); col <= Math.min(width - 1, x + 1); col += 1) {
          const near = 4 * (row * width + col);
          visible ||= ratio(near, coverage) >= required;
        }
      }
      if (!visible) return false;
    }
  }
  return core > 0;
}

/** A paint-only witness for an otherwise undecidable label overlap. */
export async function verifiesPaintedLabel(
  label: SVGTextElement | HTMLElement,
  capture: CapturePaint,
): Promise<boolean> {
  const svg = label instanceof SVGTextElement;
  if (!label.isConnected || (svg && label.querySelector('textPath'))) return false;
  await document.fonts.ready;
  const range = document.createRange();
  if (!svg) {
    const text = [...label.childNodes].filter((node) => node instanceof Text && node.data.trim());
    if (text.length !== 1 || !text[0]) return false;
    range.selectNodeContents(text[0]);
  }
  const getBounds = () => (svg ? label.getBoundingClientRect() : range.getBoundingClientRect());
  const bounds = getBounds();
  // Axe inspects the full gallery, including scrollable labels well outside the
  // test frame. Capture them where an actual user can scroll to read them.
  if (
    bounds.left < 0 ||
    bounds.top < 0 ||
    bounds.right > innerWidth ||
    bounds.bottom > innerHeight
  ) {
    label.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
  // Blink returns an SVGMatrix with affine components and no DOMMatrix methods.
  const screenMatrix = svg ? label.getScreenCTM() : null;
  const matrix = screenMatrix && DOMMatrix.fromMatrix(screenMatrix);
  if (svg && !matrix?.is2D) return false;
  const viewport = (svg ? label.ownerSVGElement : label)?.getBoundingClientRect();
  const clip = viewport && roundedClip(getBounds(), viewport);
  if (!clip) return false;
  const captureClip = () => pixels(capture, clip);
  try {
    const textRuns = svg ? exampleTextRuns(label) : [{ element: label }];
    if (!textRuns?.length) return false;
    const runs = new Set(textRuns.map(({ element }) => element));
    const painted = await captureClip();
    const background = await suppressInk(label, captureClip);
    for (const run of runs) {
      const transform = run instanceof SVGTextContentElement ? run.getScreenCTM() : null;
      const required = requiredTextContrast(
        getComputedStyle(run),
        transform ? Math.hypot(transform.c, transform.d) : 1,
      );
      const reference =
        svg && matrix && run instanceof SVGTextContentElement
          ? svgReference(label, matrix, run)
          : htmlReference(label as HTMLElement);
      const mask = await referenceMask(reference, captureClip);
      if (!matchesInk(painted, background, mask, required)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
