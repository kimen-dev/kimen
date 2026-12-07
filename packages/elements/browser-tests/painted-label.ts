import { contrast, exampleTextRuns, parseColor, requiredTextContrast } from './contracts';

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
  ink: string,
  ground: string,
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
    copy.style.setProperty('fill', ink, 'important');
    copy.style.setProperty('fill-opacity', run === visible ? '1' : '0', 'important');
    // Keep stroked text on the same rasterization path. A stroke in the
    // mask's background colour preserves coverage without contributing ink.
    copy.style.setProperty('stroke', style.stroke === 'none' ? 'none' : ground, 'important');
    copy.style.setProperty('stroke-width', style.strokeWidth, 'important');
    copy.style.setProperty('paint-order', style.paintOrder, 'important');
  }
  cloned.removeAttribute('transform');
  cloned.style.removeProperty('transform');
  const group = document.createElementNS(svgNamespace, 'g');
  group.setAttribute('transform', matrix.toString());
  group.append(cloned);
  svg.append(group);
  return svg;
}

function htmlReference(label: HTMLElement, ink: string): HTMLElement {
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
    background: 'none',
    color: ink,
    outline: 'none',
    boxShadow: 'none',
    textShadow: 'none',
    webkitTextFillColor: ink,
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

async function pixels(capture: CapturePaint, clip: PaintClip, scale: number): Promise<ImageData> {
  const image = new Image();
  image.src = `data:image/png;base64,${await capture(clip, scale)}`;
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

async function referenceMask(
  reference: Element,
  ground: number,
  capture: () => Promise<ImageData>,
) {
  const layer = document.createElement('div');
  layer.popover = 'manual';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'all:initial;position:fixed;inset:0;width:100%;height:100%;padding:0;margin:0;border:0;pointer-events:none;overflow:hidden';
  layer.style.backgroundColor = ground ? 'white' : 'black';
  layer.append(reference);
  document.body.append(layer);
  try {
    layer.showPopover();
    return await capture();
  } finally {
    layer.remove();
  }
}

function matchesInk(
  painted: ImageData,
  background: ImageData,
  mask: ImageData,
  required: number,
  referenceGround: number,
  referenceInk: number,
  alignment: number,
) {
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
  const ground = referenceGround * 3;
  const coverageAt = (index: number) => {
    const stencil = read(mask, index);
    return (stencil.r + stencil.g + stencil.b - ground) / (referenceInk - ground);
  };
  let peak = 0;
  for (let index = 0; index < data.length; index += 4) {
    peak = Math.max(peak, coverageAt(index));
  }
  if (peak === 0) return false;
  // Small glyphs may have no fully covered pixel on this engine's rasterizer.
  // Test the core of the rendered glyphs relative to their measured coverage.
  const coreThreshold = peak * (207 / 255);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = 4 * (y * width + x);
      const coverage = coverageAt(index);
      if (coverage < coreThreshold) continue;
      // Allow one CSS pixel for antialiasing and fractional alignment of the
      // reference. Every interior glyph region still needs visible ink.
      let visible = false;
      for (
        let row = Math.max(0, y - alignment);
        row <= Math.min(height - 1, y + alignment);
        row += 1
      ) {
        for (
          let col = Math.max(0, x - alignment);
          col <= Math.min(width - 1, x + alignment);
          col += 1
        ) {
          const near = 4 * (row * width + col);
          visible ||= ratio(near, coverage) >= required;
        }
      }
      if (!visible) return false;
    }
  }
  return true;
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
  // Axe may report a label inside the frame but clipped by the diagram's own
  // scrollport. Bring it into view before measuring the actual painted ink.
  label.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  // Blink returns an SVGMatrix with affine components and no DOMMatrix methods.
  const screenMatrix = svg ? label.getScreenCTM() : null;
  const matrix = screenMatrix && DOMMatrix.fromMatrix(screenMatrix);
  if (svg && !matrix?.is2D) return false;
  const viewport = (svg ? label.ownerSVGElement : label)?.getBoundingClientRect();
  const clip = viewport && roundedClip(getBounds(), viewport);
  if (!clip) return false;
  const verifyAtScale = async (scale: number): Promise<boolean> => {
    const captureClip = () => pixels(capture, clip, scale);
    const textRuns = svg ? exampleTextRuns(label) : [{ element: label }];
    if (!textRuns?.length) return false;
    const runs = new Set(textRuns.map(({ element }) => element));
    const painted = await captureClip();
    const background = await suppressInk(label, captureClip);
    for (const run of runs) {
      const transform = run instanceof SVGTextContentElement ? run.getScreenCTM() : null;
      const style = getComputedStyle(run);
      const required = requiredTextContrast(
        style,
        transform ? Math.hypot(transform.c, transform.d) : 1,
      );
      // Font antialiasing can depend on the foreground color. Use that ink
      // for the isolated mask so coverage agrees with the real rasterization.
      const { r, g, b, a } = parseColor(svg ? style.fill : style.color);
      if (a === 0) return false;
      const ink = `rgb(${[r, g, b].join(' ')})`;
      const referenceInk = r + g + b;
      const ground = referenceInk < 382.5 ? 255 : 0;
      const reference =
        svg && matrix && run instanceof SVGTextContentElement
          ? svgReference(label, matrix, run, ink, ground ? 'white' : 'black')
          : htmlReference(label as HTMLElement, ink);
      const mask = await referenceMask(reference, ground, captureClip);
      const alignment = Math.max(1, Math.round(mask.width / clip.width));
      if (!matchesInk(painted, background, mask, required, ground, referenceInk, alignment))
        return false;
    }
    return true;
  };
  try {
    // At CSS-pixel resolution every pixel in a thin stroke can be antialiased.
    // Retry an inconclusive SVG capture at native subpixel resolution.
    return (await verifyAtScale(1)) || (svg && (await verifyAtScale(4)));
  } catch {
    return false;
  }
}
