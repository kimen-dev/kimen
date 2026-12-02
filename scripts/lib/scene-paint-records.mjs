/**
 * Return SVG paint in drawing order, indexed by authored part. The page's
 * computed style is the authority for presentation attributes and CSS.
 */
export function scenePaintRecords(svg, partAttribute = 'part', coordinateSpace = 'screen') {
  const shapeNames = new Set([
    'circle',
    'ellipse',
    'line',
    'path',
    'polygon',
    'polyline',
    'rect',
    'text',
    'use',
  ]);
  const geometryKeys = [
    'x',
    'y',
    'x1',
    'y1',
    'x2',
    'y2',
    'cx',
    'cy',
    'r',
    'rx',
    'ry',
    'width',
    'height',
    'd',
    'points',
    'pathLength',
    'href',
  ];
  const geometryProperties = {
    circle: ['cx', 'cy', 'r'],
    ellipse: ['cx', 'cy', 'rx', 'ry'],
    path: ['d'],
    rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
    use: ['x', 'y', 'width', 'height'],
  };
  const paintKeys = [
    'fill',
    'fill-rule',
    'fill-opacity',
    'stroke',
    'stroke-width',
    'stroke-dasharray',
    'stroke-dashoffset',
    'stroke-opacity',
    'stroke-linecap',
    'stroke-linejoin',
    'paint-order',
    'visibility',
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'letter-spacing',
    'direction',
    'text-anchor',
    'dominant-baseline',
    'vector-effect',
    'mix-blend-mode',
  ];
  const view = svg.ownerDocument.defaultView;
  const records = [];
  let layer = 0;
  const rounded = (n) => Math.round(n * 1000) / 1000 || 0;
  const canonical = (value) =>
    value
      .trim()
      .replace(/-?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/giu, (number) => String(rounded(Number(number))))
      .replace(/\s*,\s*|\s+/gu, ' ');
  // Screen matrices keep the same coordinate basis for stage and marks across engines.
  const matrixOf = (element) =>
    coordinateSpace === 'screen' ? element.getScreenCTM?.() : element.getCTM?.();
  const rootMatrix = matrixOf(svg)?.inverse();
  const defs = new Map(
    Array.from(svg.querySelectorAll('defs [id], marker[id]'), (entry) => [entry.id, entry]),
  );
  const styleOf = (element) => view.getComputedStyle(element);
  const props = (element, names) =>
    Object.fromEntries(
      names.flatMap((name) => {
        const value = element.getAttribute(name);
        return value === null ? [] : [[name, canonical(value)]];
      }),
    );
  function geometry(element, style, extra = []) {
    const values = props(element, [...geometryKeys, ...extra]);
    for (const key of geometryProperties[element.localName] ?? []) {
      const computed = style.getPropertyValue(key).trim();
      if (!computed || computed === 'auto' || (computed === 'none' && values[key] === undefined))
        continue;
      values[key] = canonical(
        key === 'd'
          ? computed.replace(/^path\(["'](.*)["']\)$/u, '$1')
          : computed.replace(/px$/u, ''),
      );
    }
    return values;
  }
  function paint(style, text) {
    return Object.fromEntries(
      paintKeys.flatMap((key) => {
        if (!text && /^(font-|letter-|direction|text-anchor|dominant-baseline)/u.test(key))
          return [];
        const value = style.getPropertyValue(key);
        return value ? [[key, canonical(value)]] : [];
      }),
    );
  }
  function reference(value, contextPaint = {}) {
    const id = /#([^"')]+)["']?\)$/u.exec(value)?.[1];
    if (!id) return undefined;
    const def = defs.get(id);
    if (!def) return { unresolved: true };
    return {
      kind: def.localName,
      geometry: props(def, [
        'viewBox',
        'refX',
        'refY',
        'markerWidth',
        'markerHeight',
        'markerUnits',
        'orient',
        'clipPathUnits',
        'transform',
      ]),
      shapes: Array.from(def.querySelectorAll('*'), (child) => {
        const style = styleOf(child);
        const computed = paint(style, child.localName === 'text');
        for (const [key, value] of Object.entries(computed)) {
          if (value === 'context-stroke' && contextPaint.stroke)
            computed[key] = contextPaint.stroke;
          if (value === 'context-fill' && contextPaint.fill) computed[key] = contextPaint.fill;
        }
        return {
          kind: child.localName,
          geometry: geometry(child, style, ['transform']),
          paint: computed,
        };
      }),
    };
  }
  function walk(element, authoredPart, effects, transforms) {
    if (['defs', 'marker', 'title', 'desc'].includes(element.localName)) return;
    const style = styleOf(element);
    if (style.getPropertyValue('display') === 'none') return;
    const part = element.getAttribute(partAttribute) ?? authoredPart;
    const kind = element.localName;
    const transform = element.getAttribute('transform');
    const chain = transform ? [...transforms, canonical(transform)] : transforms;
    const opacity = style.getPropertyValue('opacity') || '1';
    const clip = reference(
      style.getPropertyValue('clip-path') || element.getAttribute('clip-path') || '',
    );
    const nextEffects =
      opacity !== '1' || clip
        ? [...effects, { layer: layer++, opacity: Number(opacity), clip }]
        : effects;
    if (shapeNames.has(kind) && part) {
      const matrix = matrixOf(element);
      const m = rootMatrix && matrix ? rootMatrix.multiply(matrix) : undefined;
      const text = kind === 'text';
      const computed = paint(style, text);
      const marker = reference(
        style.getPropertyValue('marker-end') || element.getAttribute('marker-end') || '',
        computed,
      );
      if (!text && computed.fill === 'none' && computed.stroke === 'none' && !marker) return;
      records.push({
        part,
        kind,
        geometry: geometry(element, style),
        effects: nextEffects,
        transform: m ? [m.a, m.b, m.c, m.d, m.e, m.f].map(rounded) : chain,
        paint: computed,
        ...(marker ? { marker } : {}),
        ...(text
          ? {
              text: element.textContent,
              spans: Array.from(element.querySelectorAll('tspan'), (span) => ({
                text: span.textContent,
                geometry: props(span, ['x', 'y', 'dx', 'dy']),
                paint: paint(styleOf(span), true),
              })),
            }
          : {}),
      });
      return;
    }
    for (const child of element.children) walk(child, part, nextEffects, chain);
  }
  walk(svg, '', [], []);
  return records;
}
