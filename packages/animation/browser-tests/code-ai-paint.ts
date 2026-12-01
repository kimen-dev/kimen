export type Mode = 'standard' | 'more-contrast' | 'reduced-transparency';

function sample(
  context: CanvasRenderingContext2D,
  paint: string,
  backdrop = 'transparent',
  opacity = 1,
) {
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.globalAlpha = opacity;
  context.fillStyle = paint;
  context.fillRect(0, 0, 1, 1);
  return context.getImageData(0, 0, 1, 1).data;
}

function contrast(front: Uint8ClampedArray, back: Uint8ClampedArray): number {
  const values = [front, back].map((bytes) => {
    const linear = (index: number) => {
      const channel = (bytes[index] ?? 0) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
  });
  const [ink = 0, background = 0] = values;
  return (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05);
}

function composite(
  context: CanvasRenderingContext2D,
  paint: string,
  behind: string,
  alpha: number,
) {
  const [r, g, b, a = 0] = sample(context, paint, behind, alpha);
  return `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${String(a / 255)})`;
}

export function paintOpacity(node: Element, boundary: Element): number {
  let opacity = 1;
  for (
    let current: Element | null = node;
    current && current !== boundary;
    current = current.parentElement
  ) {
    opacity *= Number(getComputedStyle(current).opacity);
  }
  return opacity;
}

function resolveTones(svg: SVGSVGElement, context: CanvasRenderingContext2D) {
  const probe = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
  svg.append(probe);
  try {
    const paint = (role: string) => {
      probe.style.fill = `var(--_scene-${role})`;
      return sample(context, getComputedStyle(probe).fill);
    };
    return {
      accent: paint('accent-text'),
      tones: [paint('accent-soft'), paint('mark')],
    };
  } finally {
    probe.remove();
  }
}

interface PaintCheck {
  readonly part: string;
  readonly ratio: number;
  readonly minimum: number;
}

const samePaint = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
  a.every((channel, index) => channel === b[index]);

export function inspectStagePaint(
  svg: SVGSVGElement,
  mode: Mode,
): { checks: ReadonlyMap<SVGElement, PaintCheck>; translucent: readonly string[] } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Unable to sample SVG paint');

  const backdrop = getComputedStyle(svg).backgroundColor;
  // Foundation plan, rendered contrast sweep: neutral ink reaches 7:1 in more
  // contrast and branded ink keeps its 4.5:1 floor. Resolve the token through
  // SVG paint so light-dark() uses the stage's scheme before Canvas samples it.
  const { accent, tones } = resolveTones(svg, context);
  const enhanced = mode === 'more-contrast';
  const surfaces: { bounds: DOMRect; background: string; tone: boolean }[] = [];
  const checks = new Map<SVGElement, PaintCheck>();
  const translucent: string[] = [];
  if (sample(context, backdrop)[3] !== 255) translucent.push('stage');

  for (const shape of svg.querySelectorAll<SVGElement>('rect, text, tspan, circle, path')) {
    if (shape.closest('defs, marker, clipPath')) continue;
    const alpha = paintOpacity(shape, svg);
    const ink = getComputedStyle(shape);
    if (!alpha || ink.visibility === 'hidden') continue;
    const id = shape.closest('[part]')?.getAttribute('part') ?? '';
    const ownBounds = shape.getBoundingClientRect();
    const bounds =
      shape.localName === 'tspan' && !ownBounds.width
        ? (shape.closest('text')?.getBoundingClientRect() ?? ownBounds)
        : ownBounds;
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const panel = surfaces
      .slice()
      .reverse()
      .find(
        ({ bounds: box }) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
      );
    const behind = panel?.background ?? backdrop;
    const check = (paint: string, opacity: number, minimum: number) => {
      const ratio = contrast(sample(context, paint, behind, opacity), sample(context, behind));
      checks.set(shape, { part: id, ratio, minimum });
    };
    const fillOpacity = alpha * Number(ink.fillOpacity);
    const strokeOpacity = alpha * Number(ink.strokeOpacity);
    switch (shape.localName) {
      case 'text':
      case 'tspan': {
        if (!bounds.width || !bounds.height || !shape.textContent.trim()) break;
        const tonedInk = samePaint(sample(context, ink.fill), accent);
        check(ink.fill, fillOpacity, enhanced && !panel?.tone && !tonedInk ? 7 : 4.5);
        break;
      }
      case 'rect': {
        if (!bounds.width || !bounds.height) break;
        if (sample(context, ink.fill, 'transparent', fillOpacity)[3] !== 255) translucent.push(id);
        if (/^(?:[ab]?b\d+|u)$/u.test(id)) check(ink.fill, fillOpacity, 3);
        if (id === 'cur') check(ink.stroke, strokeOpacity, 3);
        const fill = sample(context, ink.fill);
        surfaces.push({
          bounds,
          background: composite(context, ink.fill, behind, fillOpacity),
          tone: tones.some((role) => samePaint(fill, role)),
        });
        break;
      }
      case 'circle':
        if (ink.fill !== 'none') check(ink.fill, fillOpacity, 3);
        break;
      case 'path':
        if (ink.stroke !== 'none' && (bounds.width || bounds.height))
          check(ink.stroke, strokeOpacity, enhanced ? 4.5 : 3);
        break;
    }
  }
  return { checks, translucent };
}

export function verifySceneSvgText(svg: SVGSVGElement) {
  let measuredFrame: ReturnType<typeof inspectStagePaint> | undefined;
  return (key: string, node: Element | undefined): boolean => {
    // Axe cannot infer an SVG backdrop or assess a very short text run.
    if (
      !['imgNode', 'shortTextContent', 'nonBmp'].some(
        (reason) => key === `color-contrast/${reason}`,
      )
    )
      return false;
    if (!(node instanceof SVGElement) || !node.matches('text, tspan')) return false;
    measuredFrame ??= inspectStagePaint(svg, 'standard');
    const measured = measuredFrame.checks.get(node);
    return measured !== undefined && measured.ratio >= measured.minimum;
  };
}
