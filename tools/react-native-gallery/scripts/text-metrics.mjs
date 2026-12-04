const semanticMetric = /^ki\.(?:typography|font)\.(?:size|line-height|letter-spacing)\./u;
const namedMetric = /(?:^|[.-])(?:font-size|line-height|letter-spacing)(?:[.-]|$)/u;
const dimensionName = /(?:^|[.-])(?:size|leading)(?:[.-]|$)/u;
const describesTextMetric = /\b(?:(?:font|text|type) size|(?:line|letter) (?:height|spacing))\b/iu;
const reference = /^\{([^{}]+)\}$/u;

export function textMetrics(documents) {
  const metrics = new Set();
  const aliases = new Map();
  function visit(node, path) {
    if (!node || typeof node !== 'object') return;
    if (!Object.hasOwn(node, '$value')) {
      for (const [part, child] of Object.entries(node)) {
        if (!part.startsWith('$')) visit(child, [...path, part]);
      }
      return;
    }

    const name = path.join('.');
    if (
      semanticMetric.test(name) ||
      namedMetric.test(name) ||
      (dimensionName.test(name) && describesTextMetric.test(node.$description ?? ''))
    )
      metrics.add(name);

    // The same alias can resolve differently by theme or density. A text
    // metric keeps its role even when one composition aliases a spacing value.
    const target = typeof node.$value === 'string' && reference.exec(node.$value)?.[1];
    if (target && dimensionName.test(name)) {
      if (!aliases.has(target)) aliases.set(target, new Set());
      aliases.get(target).add(name);
    }
  }

  for (const document of documents) visit(document, []);
  for (const metric of metrics) {
    for (const alias of aliases.get(metric) ?? []) metrics.add(alias);
  }
  return [...metrics].map((name) => name.replaceAll('.', '-')).sort();
}
