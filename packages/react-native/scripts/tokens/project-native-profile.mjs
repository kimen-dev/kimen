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
  const suffix = ['-letter-spacing', '-line-height'].find((end) => name.endsWith(end));
  if (!suffix) return undefined;
  const prefix = name.slice(0, -suffix.length);
  return [`${prefix}-font-size`, `${prefix}-size`].find(has);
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
    /^(?:ki-typography-size-title-1|ki-empty-state-heading-size(?:-sm)?|ki-tooltip-rich-font-size)$/u.test(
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
    localFont !== undefined || inherited || richHeading || name.endsWith('-line-height')
      ? font / 100
      : undefined;
  return numeric(value, font, undefined, percent);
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

function shadows(value, resolveMix, length) {
  if (value === 'none' || value === '0 0 rgba(0, 0, 0, 0)') return [];
  if (typeof value === 'string') throw new Error(`Unsupported native shadow ${value}`);
  if (Array.isArray(value)) return value.flatMap((layer) => shadows(layer, resolveMix, length));
  const { color: ink, offsetX, offsetY, blur = 0, spread = 0, inset = false } = value;
  return [
    {
      offsetX: length(offsetX),
      offsetY: length(offsetY),
      blurRadius: length(blur),
      spreadDistance: length(spread),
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
  const weight = Number({ normal: 400, bold: 700 }[value] ?? value);
  return Math.max(100, Math.min(900, Math.round(weight / 100) * 100));
}

// Split CSS lists without splitting the commas inside a color function.
function gradient(value, resolveMix, useCurrentColor) {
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
  const stops = parts.map((stop, index) => {
    const item =
      /^(#[\da-f]+|rgba?\([^()]+\)|transparent|currentColor)(?:\s+(\d+(?:\.\d+)?)%)?$/iu.exec(stop);
    if (!item || (item[1] === 'currentColor' && !useCurrentColor)) return null;
    return {
      color: color(item[1], resolveMix),
      offset: item[2] === undefined ? index / (parts.length - 1) : Number(item[2]) / 100,
    };
  });
  return stops.includes(null) ? null : { angle: angle ?? 180, stops };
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
    return value === 'inherit' ? value : fontWeight(value);
  if (/(?:^|-)transform(?:-|$)/u.test(name) && typeof value === 'string') {
    if (value === 'none') return [];
    const scale = /^scale\(([\d.]+)\)$/u.exec(value);
    if (scale) return [{ scale: Number(scale[1]) }];
    const rotate = /^rotate\((-?[\d.]+)(deg|rad)\)$/u.exec(value);
    return rotate ? [{ rotate: rotate[1] + rotate[2] }] : null;
  }
  if (typeof value === 'string' && (type === 'gradient' || value.startsWith('linear-gradient('))) {
    return gradient(value, resolveMix, name === 'ki-skeleton-shimmer-image');
  }
  if (value === 'fit-content' || value === 'max-content' || value === 'min-content') return 'auto';
  if (type === 'fontWeight') return fontWeight(value);
  if (typeof value === 'number') return length(value);
  const isInk = typeof value === 'string' && /^(?:#|rgba?\(|color-mix\()/u.test(value);
  const firstLayer = Array.isArray(value)
    ? value.find((layer) => typeof layer === 'object')
    : value;
  const shadowShape =
    firstLayer !== null && typeof firstLayer === 'object' && 'offsetX' in firstLayer;
  if (isInk) return color(value, resolveMix);
  if (name.endsWith('-shadow') || shadowShape || type === 'shadow') {
    return shadows(value, resolveMix, length);
  }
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
  if (type === 'border')
    return {
      color: color(value.color, resolveMix),
      width: length(value.width),
      style: value.style,
    };
  if (type === 'typography') {
    const fontSize = length(value.fontSize);
    return {
      fontFamily: family(value.fontFamily),
      fontSize,
      fontWeight: fontWeight(value.fontWeight),
      lineHeight:
        typeof value.lineHeight === 'number'
          ? value.lineHeight * fontSize
          : length(value.lineHeight, fontSize),
      letterSpacing: length(value.letterSpacing ?? 0, fontSize),
    };
  }
  if (type === 'cubicBezier' && (!Array.isArray(value) || value.length !== 4)) {
    throw new Error(`Invalid native easing ${name}`);
  }
  if (type === 'cubicBezier' || typeof value === 'boolean') return value;
  return typeof value === 'string' && visualKeyword.test(value) ? value : null;
}

export function projectNativeProfile(profile, resolveMix, included, relative) {
  const { tokenValue, has } = profile;
  const entries = [...included].sort();
  const tokens = {};
  const failures = [];
  for (const name of entries) {
    try {
      const { type, value } = tokenValue(name);
      const unit = numericParts(value)?.unit;
      if (relative) {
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
