const numberWithUnit = /^([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)([a-z]+|%)?$/iu;
const dimensionUnit = /^(?:-?(?:\d+(?:\.\d+)?|\.\d+))(?:px|r?em)$/u;
const CSS_BASE_DP = 16;
const absoluteUnits = {
  px: 1,
  rem: CSS_BASE_DP,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  q: 96 / 101.6,
  pt: 96 / 72,
  pc: 16,
  ms: 1,
  s: 1000,
};

function numericParts(value) {
  const dimension =
    value !== null && typeof value === 'object' ? `${value.value}${value.unit}` : value;
  const match = typeof dimension === 'string' && numberWithUnit.exec(dimension);
  return match ? { amount: Number(match[1]), unit: match[2]?.toLowerCase() ?? '' } : undefined;
}

function numeric(value, em, lh, percent) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parts = numericParts(value);
  const unit = parts?.unit;
  const scale = { '': 1, em, lh, '%': percent, ...absoluteUnits };
  const multiplier = Object.hasOwn(scale, unit) ? scale[unit] : undefined;
  const length = parts?.amount * multiplier;
  if (!Number.isFinite(length)) {
    throw new Error(
      `Unsupported native numeric token ${JSON.stringify(value)} or missing length basis`,
    );
  }
  return length;
}

function matchingFontSize(name, has) {
  const match = /^(.*?)-(?:letter-spacing|line-height)(-.*)?$/u.exec(name);
  if (!match) return undefined;
  const [, prefix, suffix = ''] = match;
  return [`${prefix}-font-size${suffix}`, `${prefix}-size${suffix}`].find(has);
}

function consumerLength(profile, name, value, localFont) {
  const unit = numericParts(value)?.unit;
  if (unit !== 'em' && unit !== 'lh' && unit !== '%') return numeric(value);

  const button = /^(ki-button-(?:xs|sm|md|lg|xl))-(.+)$/u.exec(name);
  const buttonFont = button && `${button[1]}-font-size`;
  const buttonLine = button && `${button[1]}-line-height`;
  const readLength = (token) => consumerLength(profile, token, profile.tokenValue(token).value);
  if (unit === 'lh') {
    // When setting font-size or line-height, lh refers to the parent's line height.
    const line =
      buttonLine && name !== buttonLine && name !== buttonFont ? readLength(buttonLine) : undefined;
    return numeric(value, undefined, line);
  }

  const role = /^ki-typography-line-height-(.+)$/u.exec(name)?.[1];
  // Title aliases inherit the empty-state or tooltip heading's own parent.
  const inherited =
    name === buttonFont ||
    /^(?:ki-typography-size-(?:title|heading)-[12]|ki-empty-state-heading-size(?:-sm)?|ki-tooltip-rich-font-size)$/u.test(
      name,
    );
  const richHeading = name === 'ki-tooltip-rich-heading-size';
  const fontKey = richHeading
    ? 'ki-tooltip-rich-font-size'
    : buttonFont || (role ? `ki-typography-size-${role}` : matchingFontSize(name, profile.has));
  // These styles inherit the document font on web. Relative component dimensions
  // with no single known font context fail at build time.
  const font =
    localFont ??
    (inherited || name.startsWith('ki-card-')
      ? CSS_BASE_DP
      : fontKey && profile.has(fontKey)
        ? readLength(fontKey)
        : undefined);
  const percent =
    localFont !== undefined || inherited || richHeading || /-line-height(?:-|$)/u.test(name)
      ? font / 100
      : undefined;
  return numeric(value, font, undefined, percent);
}

// Markdown headings inherit the prose font size. Keep this projection in the
// Markdown group so other components can use the same semantic typography role.
export function markdownHeadings(tokenValue, typography) {
  const values = {};
  for (const role of ['heading-1', 'heading-2', 'title-1', 'title-2']) {
    const size = `ki-typography-size-${role}`;
    const line = `ki-typography-line-height-${role}`;
    const raw = tokenValue(size).value;
    if (!['em', '%'].includes(numericParts(raw)?.unit)) continue;
    const body = typography['body-2'].fontSize;
    const fontSize = numeric(raw, body, undefined, body / 100);
    const lineHeight = tokenValue(line).value;
    values[role] = {
      fontSize,
      lineHeight:
        typeof lineHeight === 'number'
          ? lineHeight * fontSize
          : numeric(lineHeight, fontSize, undefined, fontSize / 100),
    };
  }
  return values;
}

function color(value, resolveMix) {
  if (
    typeof value === 'string' ||
    (value !== null && typeof value === 'object' && 'colorSpace' in value)
  ) {
    const resolved = resolveMix(value);
    if (typeof resolved === 'string' && !resolved.startsWith('color-mix(')) return resolved;
  }
  throw new Error(`Unsupported native colour ${JSON.stringify(value)}`);
}

const nativeColor = /^(?:#[\da-f]{3,4}|#[\da-f]{6}|#[\da-f]{8}|rgba?\([\d.,\s]+\)|transparent)$/iu;

function consumerColor(value, resolveMix) {
  const resolved = color(value, resolveMix);
  if (!nativeColor.test(resolved)) {
    throw new Error(
      `Unsupported native colour ${JSON.stringify(value)}; use a resolved sRGB colour`,
    );
  }
  return resolved;
}

function shadows(value, resolveMix, length, consumer) {
  if (value === 'none' || value === '0 0 rgba(0, 0, 0, 0)') return [];
  if (typeof value === 'string') throw new Error(`Unsupported native shadow ${value}`);
  if (Array.isArray(value))
    return value.flatMap((layer) => shadows(layer, resolveMix, length, consumer));
  const { color: ink, offsetX, offsetY, blur = 0, spread = 0, inset = false } = value;
  const blurRadius = length(blur);
  if (consumer && (typeof inset !== 'boolean' || blurRadius < 0)) {
    throw new Error('Native shadows require a boolean inset and a nonnegative blur');
  }
  return [
    {
      offsetX: length(offsetX),
      offsetY: length(offsetY),
      blurRadius,
      spreadDistance: length(spread),
      color: consumer ? consumerColor(ink, resolveMix) : color(ink, resolveMix),
      inset,
    },
  ];
}

function family(value) {
  const name = Array.isArray(value) ? value[0] : value.split(',')[0];
  return name.trim().replaceAll(/^['"]|['"]$/gu, '');
}

function fontWeight(value, consumer) {
  const weight = Number({ normal: 400, bold: 700 }[value] ?? value);
  if (consumer && !(weight >= 100 && weight <= 900 && weight % 100 === 0)) {
    throw new Error('Native font weight must be normal, bold or a multiple of 100 from 100 to 900');
  }
  return Math.max(100, Math.min(900, Math.round(weight / 100) * 100));
}

// Split CSS lists without splitting the commas inside a color function.
function gradient(value, resolveMix, useCurrentColor, consumer) {
  const match = /^linear-gradient\((.*)\)$/u.exec(value);
  if (!match) return null;
  let depth = 0;
  let head = 0;
  const parts = [];
  for (const [index, character] of Array.from(match[1]).entries()) {
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === ',' && depth === 0) {
      parts.push(match[1].slice(head, index).trim());
      head = index + 1;
    }
  }
  parts.push(match[1].slice(head).trim());
  const directions = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 };
  const direction = parts[0];
  const degrees = /^(-?[\d.]+)deg$/u.exec(direction);
  const angle = degrees ? Number(degrees[1]) : directions[direction];
  if (angle !== undefined) parts.shift();
  if (parts.length < 2) return null;
  const stops = parts.map((stop) => {
    const item =
      /^(#[\da-f]+|rgba?\([^()]+\)|transparent|currentColor)(?:\s+(\d+(?:\.\d+)?)%)?$/iu.exec(stop);
    if (!item || (item[1] === 'currentColor' && !useCurrentColor)) return null;
    return {
      color:
        consumer && item[1] !== 'currentColor'
          ? consumerColor(item[1], resolveMix)
          : color(item[1], resolveMix),
      offset: item[2] === undefined ? undefined : Number(item[2]) / 100,
    };
  });
  if (stops.includes(null) || (consumer && stops.some(({ offset }) => offset > 1))) return null;
  stops[0].offset ??= 0;
  stops.at(-1).offset ??= 1;
  let previous = 0;
  for (let index = 1; index < stops.length; index += 1) {
    const stop = stops[index];
    if (stop.offset === undefined) continue;
    const start = stops[previous].offset;
    stop.offset = Math.max(start, stop.offset);
    for (let between = previous + 1; between < index; between += 1) {
      stops[between].offset =
        start + ((stop.offset - start) * (between - previous)) / (index - previous);
    }
    previous = index;
  }
  return { angle: angle ?? 180, stops };
}

const visualKeyword =
  /^(?:auto|center|start|end|flex-start|flex-end|stretch|space-between|space-around|space-evenly|normal|solid|dashed|dotted|hidden|visible|contain|cover|repeat|nowrap|wrap|row|column|row-reverse|column-reverse|transparent|uppercase|lowercase|capitalize|\d+(?:\.\d+)?%)$/u;

export function isQuaternaryHoverToken(name) {
  return /^ki-button-quaternary-(?:(?:neutral|success|danger)-hover-(?:bg|fg|border)|hover-shadow)$/u.test(
    name,
  );
}

const pointerPaint = [
  /^ki-link-(?:neutral-)?hover-fg$/u,
  /^ki-button-(?:primary|secondary|tertiary|quaternary|ghost)-(?:neutral|success|danger)-hover-(?:bg|fg|border)$/u,
  /^ki-button-(?:primary|secondary|tertiary|quaternary|ghost)-hover-(?:overlay|shadow)$/u,
  /^ki-(?:icon-)?button-(?:outline-hover-(?:bg|fg|border)|toggle-unselected-hover-overlay)$/u,
  /^ki-fab(?:-menu-trigger|-menu-item)?(?:-primary|-surface)?-hover-(?:bg|overlay|shadow)$/u,
  /^ki-(?:input|select)-hover-(?:bg|fg|border|label-fg|placeholder-fg)$/u,
  /^ki-(?:details-summary|search-bar)-hover-(?:bg|fg|border)$/u,
  /^ki-pagination-arrow-hover-(?:bg|fg)$/u,

  /^ki-sources-summary-hover-(?:bg|overlay)$/u,
  /^ki-suggestion(?:-card)?-hover-(?:bg|fg|overlay|description-bg|description-fg)$/u,
  /^ki-(?:ai-label-hover-overlay|citation-hover-(?:bg|fg))$/u,
];

function convert(name, type, value, resolveMix, length, consumer) {
  if (
    /-backdrop-/u.test(name) ||
    (/(?:^|-)hover(?:-|$)/u.test(name) && !pointerPaint.some((pattern) => pattern.test(name)))
  )
    return null;
  if (name.startsWith('ki-link-') && name.endsWith('-hover-fg') && value === 'inherit')
    return value;
  if (name === 'ki-link-font-weight' || name === 'ki-code-keyword-weight')
    return value === 'inherit' ? value : fontWeight(value, consumer);
  if (/(?:^|-)transform(?:-|$)/u.test(name) && typeof value === 'string') {
    if (value === 'none') return [];
    const scale = /^scale\(([\d.]+)\)$/u.exec(value);
    if (scale) return [{ scale: Number(scale[1]) }];
    const rotate = /^rotate\((-?[\d.]+)(deg|rad)\)$/u.exec(value);
    if (rotate) return [{ rotate: rotate[1] + rotate[2] }];
    if (consumer) throw new Error('Use a single scale or rotate transform, or none');
    return null;
  }
  if (consumer) {
    if (type === 'color') return consumerColor(value, resolveMix);
    if (type === 'dimension') return length(value);
    if (type === 'duration') {
      if (!['s', 'ms'].includes(numericParts(value)?.unit)) {
        throw new Error('Native duration must be in ms or s');
      }
      return length(value);
    }
    if (name.endsWith('-image') && value === 'none') return null;
  }
  if (
    type === 'gradient' ||
    (typeof value === 'string' &&
      (value.startsWith('linear-gradient(') || (consumer && name.endsWith('-image'))))
  ) {
    const paint =
      typeof value === 'string' &&
      gradient(value, resolveMix, name === 'ki-skeleton-shimmer-image', consumer);
    if (consumer && !paint) {
      throw new Error(
        'Native gradient requires one linear gradient with plain colour stops and optional 0–100% positions',
      );
    }
    return paint || null;
  }
  if (value === 'fit-content' || value === 'max-content' || value === 'min-content') return 'auto';
  if (type === 'fontWeight') return fontWeight(value, consumer);
  if (typeof value === 'number') return length(value);
  const isInk = typeof value === 'string' && /^(?:#|rgba?\(|color-mix\()/u.test(value);
  const firstLayer = Array.isArray(value)
    ? value.find((layer) => typeof layer === 'object')
    : value;
  const shadowShape =
    firstLayer !== null && typeof firstLayer === 'object' && 'offsetX' in firstLayer;
  if (isInk && !consumer) return color(value, resolveMix);
  if (name.endsWith('-shadow') || shadowShape || type === 'shadow') {
    return shadows(value, resolveMix, length, consumer);
  }
  if (isInk) return consumerColor(value, resolveMix);
  if (type === 'color' && typeof value === 'string' && visualKeyword.test(value))
    return color(value, resolveMix);
  if (
    type === 'dimension' ||
    type === 'duration' ||
    type === 'number' ||
    (typeof value === 'string' && dimensionUnit.test(value)) ||
    (consumer && numericParts(value)?.unit)
  )
    return length(value);
  if (type === 'fontFamily' || /(?:^|-)font-family(?:-|$)/u.test(name)) return family(value);
  if (type === 'border') {
    if (consumer && value.style !== 'solid')
      throw new Error('Native border requires a solid stroke');
    return {
      color: consumer ? consumerColor(value.color, resolveMix) : color(value.color, resolveMix),
      width: length(value.width),
      style: value.style,
    };
  }
  if (type === 'typography') {
    const fontSize = length(value.fontSize);
    return {
      fontFamily: family(value.fontFamily),
      fontSize,
      fontWeight: fontWeight(value.fontWeight, consumer),
      lineHeight:
        typeof value.lineHeight === 'number'
          ? value.lineHeight * fontSize
          : length(value.lineHeight, fontSize),
      letterSpacing: length(value.letterSpacing ?? 0, fontSize),
    };
  }
  if (
    type === 'cubicBezier' &&
    (!Array.isArray(value) ||
      value.length !== 4 ||
      (consumer &&
        (!value.every(Number.isFinite) || [value[0], value[2]].some((x) => x < 0 || x > 1))))
  ) {
    throw new Error(`Invalid native easing ${name}`);
  }
  if (type === 'cubicBezier' || typeof value === 'boolean') return value;
  return typeof value === 'string' && visualKeyword.test(value) ? value : null;
}

// Shared web tokens with context-dependent defaults keep their standalone
// control defaults in the native theme and accept a concrete consumer override.
const NATIVE_DEFAULTS = new Map([
  ['ki-button-toggle-radius', 'ki-control-radius-track'],
  ['ki-chip-radius', 'ki-control-radius-item'],
  ['ki-input-sm-font-size', 'ki-typography-size-caption-2'],
]);

export function projectNativeProfile(profile, resolveMix, included, relative) {
  const { tokenValue, has } = profile;
  const entries = [...included].sort();
  const tokens = {};
  const failures = [];
  for (const name of entries) {
    try {
      const authored = tokenValue(name);
      const fallback = authored.value === 'initial' && NATIVE_DEFAULTS.get(name);
      const { type, value } = fallback ? tokenValue(fallback) : authored;
      const unit = numericParts(value)?.unit;
      if (relative) {
        if (
          name === 'ki-button-inline-size' &&
          value !== 'fit-content' &&
          value !== 'auto' &&
          unit !== '%'
        ) {
          throw new Error('Native Button width requires fit-content, auto or a percentage');
        }
        if (relative.ratios.has(name)) {
          if (unit !== 'em') throw new Error('This native token requires an em ratio');
          tokens[name] = { em: numeric(value, 1) };
        } else if (unit === '%' && relative.percentages.has(name)) {
          tokens[name] = `${numericParts(value).amount}%`;
        } else {
          tokens[name] = convert(
            name,
            type,
            value,
            resolveMix,
            (raw, font) => consumerLength(profile, name, raw, font),
            true,
          );
        }
        if (
          relative.numeric.has(name) &&
          tokens[name] !== null &&
          typeof tokens[name] !== 'number'
        ) {
          throw new Error('This native token requires a numeric value');
        }
      } else {
        const family = name.endsWith('-letter-spacing') && matchingFontSize(name, has);
        const fontSize = family ? numeric(tokenValue(family).value, CSS_BASE_DP) : undefined;
        tokens[name] =
          unit === 'em' && fontSize === undefined
            ? { em: numeric(value, 1) }
            : convert(
                name,
                type,
                value,
                resolveMix,
                (raw, font) => numeric(raw, font ?? fontSize ?? CSS_BASE_DP),
                false,
              );
      }
    } catch (error) {
      failures.push(`${name}: ${error.message}`);
    }
  }
  if (failures.length) throw new Error(`Unable to convert native tokens:\n${failures.join('\n')}`);
  const typography = {};
  for (const name of entries.filter((key) => key.startsWith('ki-typography-size-'))) {
    const role = name.slice('ki-typography-size-'.length);
    const line = `ki-typography-line-height-${role}`;
    if (!has(line)) continue;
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
      lineHeight:
        typeof raw === 'number' ? raw * fontSize : relative ? tokens[line] : numeric(raw, fontSize),
    };
  }
  return { tokens, typography };
}
