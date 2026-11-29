const REFERENCE = /var\((--ki-[a-z0-9-]+)/gu;
const RELEVANT_VALUE =
  /^(?:-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem)|none|0 0 rgba\(0,\s*0,\s*0,\s*0\))$/iu;
const ROLE_TOKEN =
  /^--ki-(?:radius-round$|elevation-e[1-9]\d*$|focus-primary$|(?:surface|text|outline|focus|color)-(?:info|success|warning|danger)-)/u;
const CONTROL_HEIGHT = /(?:^|-)(?:min-)?height(?:-(?:xs|sm|md|lg|xl))?$/u;
const CONTROL_SIZE = /(?:^|-)(?:block-)?size$/u;
const NON_CONTROL =
  /(?:^|-)(?:line|font|glyph|indicator|track|thumb|dot|badge|avatar|skeleton|separator|progress|panel|preview|scrim|popover|listbox|multiline|max)(?:-|$)/u;
const SQUARE_CONTROL =
  /(?:^|-)(?:button|control|target|item|trigger|action|dismiss|close|fab|bar)(?:-(?:xs|sm|md|lg|xl))?-(?:block-)?size$/u;
const EXCLUDED_SIZE = /(?:^|-)(?:icon|box|coarse-min)-(?:block-)?size$/u;
const HOVER = /(?:^|-)hover(?:-|$)/u;
const ACTIVE = /(?:^|-)(?:active|pressed)(?:-|$)/u;

/** Derive roles from component token sources, parts and reads in the build. */
export function onmarsInventory(onmars, sources, usage) {
  const controls = [];
  for (const [name, source] of sources) {
    const part = name.slice(5);
    if (NON_CONTROL.test(part) || EXCLUDED_SIZE.test(part)) continue;
    const height = CONTROL_HEIGHT.exec(part);
    const square = CONTROL_SIZE.test(part) && SQUARE_CONTROL.test(part);
    if (!height && !square) continue;
    const partRadius = height
      ? name.replace(/-(?:min-)?height(?=-|$)/u, '-radius')
      : name.replace(/-(?:block-)?size$/u, '-radius');
    // A fixed height describes a control or bar. Minimum heights and square
    // dimensions need a matching part radius to distinguish them from layout.
    const interactiveRadius = partRadius.replace(/-radius$/, '-interactive-radius');
    const size = /-(xs|sm|md|lg|xl)-size$/u.exec(name)?.[1];
    const buttonRadius = `--ki-button-${size}-radius`;
    let radius = null;
    if (height?.[0].includes('min-') && sources.get(interactiveRadius) === source) {
      radius = interactiveRadius;
    } else if (sources.get(partRadius) === source) {
      radius = partRadius;
    } else if (square && size && usage.get(`ki-${source}`)?.tokens.has(buttonRadius)) {
      radius = buttonRadius;
    }
    if (radius || square || (height && !height[0].includes('min-'))) controls.push([name, radius]);
  }

  const components = Map.groupBy(sources, ([, source]) => source);
  const actions = [];
  for (const [tag, { nativeAction, tokens }] of usage) {
    if (!nativeAction) continue;
    const source = tag.slice(3);
    if (!components.has(source)) continue;
    const feedback = [...tokens].filter((name) => onmars.has(name));
    const missing = [
      feedback.some((name) => HOVER.test(name)) ? null : 'hover',
      feedback.some((name) => ACTIVE.test(name)) ? null : 'active',
    ].filter(Boolean);
    if (missing.length) actions.push([source, missing.join(' and ')]);
  }

  // Only keep paths to values the design checks use. The rest of the
  // token inventory still identifies known defaults when resolving fallbacks.
  const relevant = new Map();
  function isRelevant(name, seen = new Set()) {
    if (ROLE_TOKEN.test(name)) return true;
    if (seen.has(name)) return false;
    if (relevant.has(name)) return relevant.get(name);
    const expression = onmars.get(name);
    if (expression === undefined) return false;
    seen.add(name);
    const result =
      RELEVANT_VALUE.test(expression) ||
      [...expression.matchAll(REFERENCE)].some(([, target]) => isRelevant(target, seen));
    seen.delete(name);
    relevant.set(name, result);
    return result;
  }

  const defaults = [...onmars]
    .filter(
      ([name, expression]) =>
        isRelevant(name) || (/(?:^|-)shadow(?:-|$)/u.test(name) && expression !== undefined),
    )
    .map(([name, expression]) => [name.slice(5), expression.replace(/\s+/gu, '')]);
  return {
    actions: actions.map(([source, missing]) => [
      source,
      missing,
      components.get(source).map(([name]) => name.slice(5)),
    ]),
    controls: controls.map(([height, radius]) => [height.slice(5), radius?.slice(5) ?? null]),
    defaults,
  };
}
