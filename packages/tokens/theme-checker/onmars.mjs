import exceptions from './onmars-exceptions.json' with { type: 'json' };

// Component roles and control pairs come from the generated inventory. This
// checker only resolves values local to the rule and shipped onmars defaults.
const CONTROL_CORNERS = new Map([
  [24, 6],
  [32, 8],
  [40, 10],
  [48, 12],
  [56, 14],
]);
const ROUND = '--ki-radius-round';
const VAR = /^var\((--[\w-]+)(?:,(.*))?\)$/iu;
const LENGTH = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|rem)$/iu;
const ELEVATION = /^--ki-elevation-e[1-9]\d*$/u;
// A focus halo aliases a focus ring shadow or a focus token; it is not elevation.
const FOCUS_HALO = /^--ki-(?:focus-[\w-]+|[\w-]+-focus-ring-shadow)$/u;
// A height that aliases a target size is a touch target minimum, not a control height.
const TARGET_SIZE = /^--ki-size-target-[\w-]+$/u;
const TONE = /(?:^|-)(info|success|warning|danger|error|invalid)(?:-|$)/u;
const SCENE_STATUS = /^scene-(?:positive|negative)(?:-(?:text|soft))?$/u;
const STATUS_SOURCE =
  /^--ki-(?:surface|text|outline|focus|color)-(info|success|warning|danger)(?:-|$)/u;
const FLOATING =
  /^(?:fab(?:-menu-(?:item|trigger))?(?:-(?:xs|sm|md|lg|xl|primary|surface))?|dialog(?:-fullscreen)?|drawer|popover|menu|tooltip(?:-rich)?|toast|date-picker|search-view|time-input-list|carousel-control|video-play|.+-(?:floating|listbox|popover|preview|menu))(?:-(?:rest|hover|active|pressed|disabled))?-shadow$/u;
const ROUND_PART =
  /(?:^|-)(?:avatar|dot|spinner|radio(?!-group))(?:-|$)|^(?:status-radius|progress-(?:linear|track|fill)-radius|slider-(?:track-|fill-)?radius)$/u;
const ROUND_STATE = /^(?:.*(?:toggle|chip)-)(?:.*-)?selected(?:-|$)/u;
const LEGACY_NO_SHADOW = /^00(?:rgba\(0,0,0,0\)|#0000|#00000000|transparent)$/iu;
// Deviations the founder reviewed for the onmars theme itself. A theme that
// keeps the shipped value gets no warning; any other value is checked.
const APPROVED = new Set(exceptions.map(({ code, token, value }) => `${code} ${token} ${value}`));

function pixels(value) {
  const match = LENGTH.exec(value);
  if (match) return Number(match[1]) * (match[2].toLowerCase() === 'rem' ? 16 : 1);
}

function schemeValue(value, scheme) {
  const start = 'light-dark('.length;
  let depth = 0;
  for (let index = start; index < value.length - 1; index += 1) {
    if (value[index] === '(') depth += 1;
    if (value[index] === ')') depth -= 1;
    if (value[index] === ',' && depth === 0) {
      return scheme === 0 ? value.slice(start, index) : value.slice(index + 1, -1);
    }
  }
}

function resolve(expression, valueFor, scheme = 0) {
  const aliases = [];
  let value = expression;
  while (value !== undefined) {
    if (/^light-dark\(.*\)$/iu.test(value)) {
      value = schemeValue(value, scheme);
      continue;
    }
    const reference = VAR.exec(value);
    if (!reference) break;
    const [, name, fallback] = reference;
    if (aliases.includes(name)) return { aliases, value: undefined };
    aliases.push(name);
    value = valueFor(name) ?? fallback;
  }
  return { aliases, value };
}

function isRoundAllowed(part) {
  return ROUND_STATE.test(part) || ROUND_PART.test(part);
}

function shadowProblem(part, { aliases, value }) {
  if (value?.toLowerCase() === 'none' || LEGACY_NO_SHADOW.test(value)) return;
  if (aliases.some((name) => FOCUS_HALO.test(name))) return;
  // Unresolved aliases and CSS-wide keywords depend on the cascade.
  if (value === undefined && aliases.every((name) => !ELEVATION.test(name))) return;
  if (/^(?:inherit|initial|revert(?:-layer|-rule)?|unset)$/iu.test(value)) return;
  if (!FLOATING.test(part)) return 'Use no shadow on a surface that sits on the page.';
  if (!aliases.some((name) => ELEVATION.test(name))) return 'Use a ki-elevation-* shadow.';
}

function tonalReference(expression, valueFor, seen = new Set()) {
  // Include aliases inside light-dark(), color-mix(), and var() fallbacks.
  for (const [, name] of expression?.matchAll(/var\((--[\w-]+)/gu) ?? []) {
    if (seen.has(name)) continue;
    seen.add(name);
    if (STATUS_SOURCE.test(name)) return name;
    const tone = tonalReference(valueFor(name), valueFor, seen);
    if (tone !== undefined) return tone;
  }
}

/** Internal policy used by the public checker and the shipped theme audit. */
export function checkOnmars(
  rule,
  { tokens, controls, defaults, actions },
  reportedActions,
  report,
) {
  const valueFor = (name) =>
    rule.get(name)?.text ?? defaults.get(name) ?? (tokens.has(name) ? '' : undefined);
  for (const [name, { text, offset }] of rule) {
    if (!(tokens.get(name) & 8)) continue;
    const part = name.slice(5);
    const add = (code, fix) => {
      if (!APPROVED.has(`${code} ${name} ${text.trim()}`))
        report(name, offset, code, fix, 'warning');
    };
    const source = actions.get(name);
    if (
      source &&
      !reportedActions.has(source) &&
      !/^(?:contrast-more|transparency-reduce)-/u.test(part)
    ) {
      reportedActions.add(source);
      add('onmars-action-states', `Provide hover and active feedback tokens for ki-${source}.`);
    }

    const resolved = resolve(text, valueFor);
    const round = resolved.aliases.includes(ROUND) || pixels(resolved.value) === 1000;
    if (/(?:^|-)radius(?:-|$)/u.test(part) && round && !isRoundAllowed(part)) {
      add(
        'onmars-round',
        'Use the radius of the part or control size, instead of ki-radius-round.',
      );
    }

    if (/(?:^|-)shadow(?:-|$)/u.test(part)) {
      const fix = shadowProblem(part, resolved) ?? shadowProblem(part, resolve(text, valueFor, 1));
      if (fix !== undefined) add('onmars-shadow', fix);
    }

    if (
      !SCENE_STATUS.test(part) &&
      !TONE.test(part) &&
      !/(?:^|-)(?:feedback|count-over)(?:-|$)/u.test(part)
    ) {
      const tone = tonalReference(text, valueFor);
      if (tone !== undefined) add('onmars-status-tone', `Use ${tone} only for status feedback.`);
    }
  }

  const reportedCorners = new Set();
  for (const [heightToken, radiusToken] of controls) {
    const heightDeclaration = rule.get(heightToken);
    const radiusDeclaration = rule.get(radiusToken);
    if (!heightDeclaration && !radiusDeclaration) continue;
    const resolvedHeight = resolve(valueFor(heightToken), valueFor);
    if (resolvedHeight.aliases.some((name) => TARGET_SIZE.test(name))) continue;
    const height = pixels(resolvedHeight.value);
    const corner = CONTROL_CORNERS.get(height);
    if (heightDeclaration && height !== undefined && corner === undefined) {
      report(
        heightToken,
        heightDeclaration.offset,
        'onmars-control-height',
        `Use a 24, 32, 40, 48 or 56px control height (found ${height}px).`,
        'warning',
      );
    }
    const radius = resolve(valueFor(radiusToken), valueFor);
    const size = pixels(radius.value);
    if (
      corner !== undefined &&
      size !== undefined &&
      size !== corner &&
      size !== 1000 &&
      !radius.aliases.includes(ROUND)
    ) {
      const token = radiusDeclaration ? radiusToken : heightToken;
      const fix = `Pair ${height}px height with a ${corner}px corner in ${radiusToken} (found ${size}px).`;
      const key = `${token}:${fix}`;
      if (reportedCorners.has(key)) continue;
      reportedCorners.add(key);
      report(
        token,
        radiusDeclaration?.offset ?? heightDeclaration.offset,
        'onmars-control-radius',
        fix,
        'warning',
      );
    }
  }
}
