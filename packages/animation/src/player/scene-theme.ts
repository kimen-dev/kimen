import { type MeasureText, sceneFont } from '../engine/metrics.js';

const watched = [
  'data-ki-theme',
  'data-ki-color-scheme',
  'data-ki-contrast',
  'data-ki-transparency',
  'data-ki-density',
  'class',
  'style',
  'lang',
  'dir',
];

const preferences = [
  '(prefers-color-scheme: dark)',
  '(prefers-contrast: more)',
  '(prefers-reduced-transparency: reduce)',
  '(prefers-reduced-motion: reduce)',
];

function* ancestors(host: Element): Generator<Element> {
  let current: Element | null = host;
  while (current) {
    yield current;
    const root = current.getRootNode();
    current =
      current.assignedSlot ??
      current.parentElement ??
      (root instanceof ShadowRoot ? root.host : null);
  }
}

export function sceneMoreContrast(host: HTMLElement): boolean {
  const view = host.ownerDocument.defaultView;
  return (
    view?.matchMedia('(prefers-contrast: more)').matches === true ||
    [...ancestors(host)].some((element) =>
      element.matches(':is(:root, [data-ki-theme])[data-ki-contrast="more"]'),
    )
  );
}

export function watchSceneTheme(host: HTMLElement, refresh: () => void): () => void {
  const observer = new MutationObserver(refresh);
  const elements = [...ancestors(host)];
  for (const ancestor of elements)
    observer.observe(ancestor, { attributes: true, attributeFilter: watched });
  const slots = elements.filter((element) => element.localName === 'slot');
  for (const slot of slots) slot.addEventListener('slotchange', refresh);
  const changes = preferences.map((query) => host.ownerDocument.defaultView?.matchMedia(query));
  for (const media of changes) media?.addEventListener('change', refresh);
  return () => {
    observer.disconnect();
    for (const slot of slots) slot.removeEventListener('slotchange', refresh);
    for (const media of changes) media?.removeEventListener('change', refresh);
  };
}

export function sceneLocale(
  host: HTMLElement,
  requested: string | undefined,
  pieceLocale?: string,
): string {
  const candidates = [
    requested,
    pieceLocale,
    ...Array.from(ancestors(host), (element) => element.getAttribute('lang')),
    'en',
  ];
  for (const value of candidates) {
    if (!value) continue;
    try {
      return Intl.getCanonicalLocales(value)[0] ?? 'en';
    } catch {
      /* Continue with the inherited language. */
    }
  }
  return 'en';
}

export function textMeasurer(svg: SVGSVGElement, direction: 'ltr' | 'rtl'): MeasureText {
  return (value, size, weight, family, parent = svg, preserveSpace) => {
    const node = svg.ownerDocument.createElementNS(svg.namespaceURI, 'text') as SVGTextElement;
    node.setAttribute('font-size', String(size));
    node.setAttribute('font-weight', String(weight));
    node.setAttribute('direction', direction);
    node.setAttribute('visibility', 'hidden');
    if (family && family !== 'body') node.style.fontFamily = sceneFont(family);
    if (preserveSpace) node.style.whiteSpace = 'pre';
    node.textContent = value;
    parent.append(node);
    try {
      const advance = node.getComputedTextLength();
      const bounds = parent === svg ? undefined : node.getBBox();
      return {
        width: Math.max(advance, bounds?.width ?? 0) || Array.from(value).length * size * 0.55,
        lineHeight: Math.max(size * 1.1, bounds?.height ?? 0),
      };
    } finally {
      node.remove();
    }
  };
}

const sampleBezier = (t: number, a: number, b: number) => {
  const complement = 1 - t;
  return 3 * complement ** 2 * t * a + 3 * complement * t ** 2 * b + t ** 3;
};

export function sceneEase(curve: string): (progress: number) => number {
  const raw = /^cubic-bezier\(([^)]+)\)$/u.exec(curve)?.[1];
  const [a, b, c, d] = raw?.split(',').map(Number) ?? [];
  const valid =
    a !== undefined &&
    b !== undefined &&
    c !== undefined &&
    d !== undefined &&
    [a, b, c, d].every(Number.isFinite) &&
    a >= 0 &&
    a <= 1 &&
    c >= 0 &&
    c <= 1;
  const [x1, y1, x2, y2] = valid ? [a, b, c, d] : [0.65, 0, 0.35, 1];
  return (progress) => {
    if (progress === 0 || progress === 1) return progress;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 16; i += 1) {
      const t = (low + high) / 2;
      if (sampleBezier(t, x1, x2) < progress) low = t;
      else high = t;
    }
    return sampleBezier((low + high) / 2, y1, y2);
  };
}
