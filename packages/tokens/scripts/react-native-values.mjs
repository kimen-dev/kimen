import { isPrivateFoundationToken } from './component-sheets.mjs';
import { modeValueName, MODES } from './theme-stylesheet.mjs';

const reference = /\{([^{}]+)\}/gu;
const variable = /var\(--([a-z0-9-]+)\)/gu;
const numberWithUnit = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|r?em|ms|s)?$/u;
const standaloneReference = /^\{([^{}]+)\}$/u;
const dimensionUnit = /^(?:-?(?:\d+(?:\.\d+)?|\.\d+))(?:px|r?em)$/u;
const CSS_BASE_DP = 16;

function numeric(value, em = CSS_BASE_DP) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value !== null && typeof value === 'object')
    return numeric(`${value.value}${value.unit}`, em);
  const match = typeof value === 'string' && numberWithUnit.exec(value);
  if (!match) throw new Error(`Unsupported native numeric token ${JSON.stringify(value)}`);
  const [, number, unit] = match;
  const multiplier = { rem: CSS_BASE_DP, em, s: 1000 }[unit] ?? 1;
  return Number(number) * multiplier;
}

function color(value, resolveMix) {
  if (typeof value === 'string') {
    const resolved = resolveMix(value);
    if (!resolved.startsWith('color-mix(')) return resolved;
  }
  throw new Error(`Unsupported native colour ${JSON.stringify(value)}`);
}

function shadows(value, resolveMix) {
  if (value === 'none' || value === '0 0 rgba(0, 0, 0, 0)') return [];
  if (typeof value === 'string') throw new Error(`Unsupported native shadow ${value}`);
  if (Array.isArray(value)) return value.flatMap((layer) => shadows(layer, resolveMix));
  const { color: ink, offsetX, offsetY, blur = 0, spread = 0, inset = false } = value;
  return [
    {
      offsetX: numeric(offsetX),
      offsetY: numeric(offsetY),
      blurRadius: numeric(blur),
      spreadDistance: numeric(spread),
      color: color(ink, resolveMix),
      inset,
    },
  ];
}

function family(value) {
  const name = Array.isArray(value) ? value[0] : value.split(',')[0];
  return name.trim().replaceAll(/^['"]|['"]$/gu, '');
}

function fontWeight(value) {
  const named = { normal: '400', bold: '700' };
  const text = String(value);
  return named[text] ?? text;
}

function convert(name, type, value, resolveMix) {
  if (type === 'fontWeight') return fontWeight(value);
  if (typeof value === 'number') return numeric(value);
  const isInk = typeof value === 'string' && /^(?:#|rgba?\(|color-mix\()/u.test(value);
  const firstLayer = Array.isArray(value)
    ? value.find((layer) => typeof layer === 'object')
    : value;
  const shadowShape =
    firstLayer !== null && typeof firstLayer === 'object' && 'offsetX' in firstLayer;
  if (isInk) return color(value, resolveMix);
  if (name.endsWith('-shadow') || shadowShape || type === 'shadow') {
    return shadows(value, resolveMix);
  }
  if (type === 'color') return color(value, resolveMix);
  if (
    type === 'dimension' ||
    type === 'duration' ||
    type === 'number' ||
    (typeof value === 'string' && dimensionUnit.test(value))
  )
    return numeric(value);
  if (type === 'fontFamily' || /(?:^|-)font-family(?:-|$)/u.test(name)) return family(value);
  if (type === 'border')
    return {
      color: color(value.color, resolveMix),
      width: numeric(value.width),
      style: value.style,
    };
  if (type === 'typography') {
    const fontSize = numeric(value.fontSize);
    return {
      fontFamily: family(value.fontFamily),
      fontSize,
      fontWeight: fontWeight(value.fontWeight),
      lineHeight:
        typeof value.lineHeight === 'number'
          ? value.lineHeight * fontSize
          : numeric(value.lineHeight, fontSize),
      letterSpacing: numeric(value.letterSpacing ?? 0, fontSize),
    };
  }
  if (type === 'cubicBezier' && (!Array.isArray(value) || value.length !== 4)) {
    throw new Error(`Invalid native easing ${name}`);
  }
  return value;
}

/** Resolve from the original values so a mode can reassign an alias before its consumers read it. */
export function resolveNativeComposition(dictionary, mode, resolveMix) {
  const paths = new Map(dictionary.allTokens.map((token) => [token.path.join('.'), token.name]));
  const source = new Map(dictionary.allTokens.map((token) => [token.name, token]));
  const resolved = new Map();
  const visiting = new Set();

  const active = MODES.filter(({ name }) => name === mode || mode === 'contrast-more');
  function tokenValue(name) {
    if (resolved.has(name)) return resolved.get(name);
    if (visiting.has(name)) throw new Error(`Native token cycle at ${name}`);
    const original = source.get(name);
    if (!original) throw new Error(`Missing native token ${name}`);
    visiting.add(name);
    const override = active
      .map((item) => source.get(modeValueName(item, `--${name}`).slice(2)))
      .findLast(Boolean);
    const token = override ?? original;
    const value = token.original.$value;
    const direct = typeof value === 'string' && standaloneReference.exec(value);
    const aliased = direct ? tokenValue(paths.get(direct[1])) : undefined;
    const result = {
      type: original.$type ?? token.$type ?? aliased?.type,
      value: aliased ? aliased.value : expand(value),
    };
    visiting.delete(name);
    resolved.set(name, result);
    return result;
  }

  function expand(value) {
    if (Array.isArray(value)) return value.map(expand);
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, expand(item)]));
    }
    if (typeof value !== 'string') return value;
    const direct = standaloneReference.exec(value);
    if (direct) return tokenValue(paths.get(direct[1])).value;
    return value
      .replaceAll(reference, (_, path) => String(tokenValue(paths.get(path)).value))
      .replaceAll(variable, (_, name) => String(tokenValue(name).value));
  }

  const entries = [...source.keys()]
    .filter((name) => !isPrivateFoundationToken(`--${name}`))
    .sort();
  const tokens = {};
  const failures = [];
  for (const name of entries) {
    try {
      const { type, value } = tokenValue(name);
      tokens[name] = convert(name, type, value, resolveMix);
    } catch (error) {
      failures.push(`${name}: ${error.message}`);
    }
  }
  if (failures.length) throw new Error(`Unable to convert native tokens:\n${failures.join('\n')}`);
  const typography = {};
  for (const name of entries.filter((key) => key.startsWith('ki-typography-size-'))) {
    const role = name.slice('ki-typography-size-'.length);
    const line = `ki-typography-line-height-${role}`;
    if (!source.has(line)) continue;
    const fontSize = tokens[name];
    const raw = tokenValue(line).value;
    const group = role.split('-')[0];
    const familyRole = ['display', 'heading'].includes(group) ? group : 'body';
    typography[role] = {
      fontFamily: tokens[`ki-typography-family-${familyRole}`],
      fontSize,
      fontWeight: fontWeight(
        tokens[`ki-typography-weight-${familyRole === 'body' ? 'body' : 'display'}-normal`],
      ),
      lineHeight: typeof raw === 'number' ? raw * fontSize : numeric(raw, fontSize),
    };
  }
  return { tokens, typography };
}
