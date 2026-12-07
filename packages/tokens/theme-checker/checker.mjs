import { Buffer } from 'node:buffer';
import { brotliDecompressSync } from 'node:zlib';
import { TokenType as T } from '@csstools/css-tokenizer';

import packedData from '../dist/theme-checker-data.mjs';
import { tokenValue, visitDeclarations } from './css-declarations.mjs';
import { checkOnmars } from './onmars.mjs';

const LENGTH_UNIT =
  /^(?:cap|ch|cm|em|ex|ic|in|lh|mm|pc|pt|px|q|r(?:cap|ch|em|ex|ic|lh)|(?:[sld]?v|cq)(?:b|h|i|max|min|w))$/iu;
const DIMENSION_UNIT = /^[+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?([a-z]+|%)$/iu;
const SIZE_KEYWORD =
  /^(?:auto|contain|fit-content|max-content|min-content|none|normal|stretch|(?:-webkit-|-moz-)?fill-available|available|thin|medium|thick|xx?-small|small|large|xx?x?-large|larger|smaller|math)$/iu;
const GLOBAL_KEYWORD = /^(?:inherit|initial|revert(?:-layer|-rule)?|unset)$/iu;
const COLOR_FUNCTION =
  /^(?:color(?:-mix)?|contrast-color|device-cmyk|hsla?|hwb|lab|lch|light-dark|oklab|oklch|rgba?)$/iu;
const TOKEN_TYPES = ['', 'color', 'dimension', 'duration'];

let inventory;

function tokenEntries(branches, flags, prefix) {
  return branches.flatMap((branch) => {
    if (typeof branch === 'string') return [[`${prefix}${branch ? `-${branch}` : ''}`, flags]];
    const [part, children] = branch;
    return tokenEntries(children, flags, `${prefix}-${part}`);
  });
}

function getInventory() {
  if (inventory !== undefined) return inventory;
  const [modeData, groups, panelNames, privateDefaults, onmars, units, defaults] = JSON.parse(
    brotliDecompressSync(Buffer.from(packedData, 'base64')).toString(),
  );
  // Suggestions with the same edit distance keep their alphabetical order.
  const entries = groups.flatMap(([flags, branches]) => tokenEntries(branches, flags, '--ki'));
  entries.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  const tokens = new Map(entries);
  const defaultUnits = new Map();
  for (const [index, [name, flags]] of entries.entries()) {
    if (TOKEN_TYPES[flags & 3] !== 'dimension') continue;
    let value = defaults[index];
    while (typeof value === 'number' && value > 0) value = defaults[value - 1];
    const unit =
      typeof value === 'string'
        ? DIMENSION_UNIT.exec(value)?.[1]
        : units[Array.isArray(value) ? value[1] : -value];
    defaultUnits.set(name, unit ?? 'px');
  }
  const modes = { media: new Map(), attributes: new Map() };
  const add = (map, key, flag) => map.set(key, (map.get(key) ?? 0) | flag);
  for (const [index, { activations, media }] of modeData.entries()) {
    const flag = 1 << index;
    for (const [, name, value] of media.matchAll(/\(([\w-]+):\s*([\w-]+)\)/gu)) {
      add(modes.media, `${name}:${value}`, flag);
    }
    for (const activation of activations) {
      const [, name, value] = /^\[([\w-]+)='([\w-]+)'\]$/u.exec(activation);
      add(modes.attributes, `${name}=${value}`, flag);
    }
  }
  inventory = {
    tokens,
    defaultUnits,
    modes,
    modeNames: modeData.map(({ name }) => name),
    floatingPanels: new Set(panelNames),
    privateDefaults: new Map(privateDefaults),
    onmars,
    defaults,
  };
  return inventory;
}

function onmarsData() {
  const inventory = getInventory();
  if (!Array.isArray(inventory.onmars)) return inventory.onmars;
  const [controls, actions] = inventory.onmars;
  const names = [...inventory.tokens.keys()];
  inventory.onmars = {
    tokens: inventory.tokens,
    controls: new Map(controls.map(([height, radius]) => [names[height], names[radius]])),
    defaults: new Map(
      inventory.defaults.flatMap((entry, index) => {
        const value = Array.isArray(entry) ? entry[0] : entry;
        if (typeof value === 'number' && value <= 0) return [];
        const expression = typeof value === 'number' ? `var(${names[value - 1]})` : value;
        return [[names[index], expression]];
      }),
    ),
    actions: new Map(
      actions.flatMap(([source, indexes]) => indexes.map((index) => [names[index], source])),
    ),
  };
  return inventory.onmars;
}

function distance(left, right, limit, row) {
  // Strip the shared prefix and suffix before doing the edit-distance work.
  let prefix = 0;
  while (prefix < left.length && left[prefix] === right[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < Math.min(left.length, right.length) - prefix &&
    left[left.length - 1 - suffix] === right[right.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  left = left.slice(prefix, left.length - suffix);
  right = right.slice(prefix, right.length - suffix);
  for (let j = 0; j <= right.length; j += 1) row[j] = j;
  for (let i = 1; i <= left.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    let best = i;
    for (let j = 1; j <= right.length; j += 1) {
      const cost = row[j];
      row[j] = Math.min(
        row[j - 1] + 1,
        cost + 1,
        previous + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
      previous = cost;
      best = Math.min(best, row[j]);
    }
    if (best > limit) return best;
  }
  return row[right.length];
}

function suggest(name, tokens) {
  const defaultSize = name.replace('-md-', '-');
  if (tokens.has(defaultSize)) return `Did you mean ${defaultSize}?`;

  if (name.length <= 128) {
    let limit = 3;
    let nearest = [];
    const row = new Uint8Array(name.length + limit + 1);
    for (const candidate of tokens.keys()) {
      if (Math.abs(candidate.length - name.length) > limit) continue;
      const edits = distance(name, candidate, limit, row);
      if (edits < limit) {
        nearest = [];
        limit = edits;
      }
      if (edits === limit && nearest.length < 3) nearest.push(candidate);
    }
    if (nearest.length > 0) return `Did you mean ${nearest.join(', ')}?`;
  }
  return 'Use a public Kimen token from the token reference.';
}

function dimensionFix(name, number, { tokens, defaultUnits }) {
  if (number[4].value === 0) return 'Add a length unit, for example 0px.';

  const literal = number[1];
  if (name.includes('-line-height')) {
    const size = [
      name.replace('-line-height', '-font-size'),
      name.replace('-line-height', '-size'),
    ].find((candidate) => tokens.has(candidate));
    const reason = 'Kimen line heights are lengths; components also size rows with them.';
    return size
      ? `Use calc(${literal} * var(${size})). ${reason}`
      : `Use a rem length, for example ${literal}rem. ${reason}`;
  }

  return `Add a length unit, for example ${literal}${defaultUnits.get(name)}.`;
}

function checkValue(name, type, value, report, inventory) {
  const [first] = value;
  const kind = first?.[0];
  const single = value.length === 1;
  const unit = first?.[4]?.unit ?? '';
  const identifier = tokenValue(first);
  if (single && kind === T.Ident && GLOBAL_KEYWORD.test(identifier)) return;
  if (type === 'dimension') {
    if (single && kind === T.Number) {
      report('unitless-dimension', dimensionFix(name, first, inventory));
    } else {
      // Some length tokens feed padding or radius shorthands. A list can be
      // valid at that use site, so only check simple values and clear mismatches.
      const mismatch =
        kind === undefined ||
        kind === T.Hash ||
        (kind === T.Dimension && !LENGTH_UNIT.test(unit)) ||
        (kind === T.Function && COLOR_FUNCTION.test(identifier)) ||
        (single && kind === T.Ident && !SIZE_KEYWORD.test(identifier)) ||
        (single && (kind === T.String || kind === T.URL));
      if (mismatch) report('type-mismatch', 'Use a CSS length, percentage or sizing keyword.');
    }
  }
  // Color keywords and functions can grow with CSS. Reject incompatible
  // token shapes, including the function form of a quoted URL.
  if (
    type === 'color' &&
    kind !== T.Ident &&
    kind !== T.Hash &&
    (kind !== T.Function || /^(?:url|src)$/iu.test(identifier))
  ) {
    report('type-mismatch', 'Use a CSS color.');
  }
  if (type === 'duration') {
    const timeValue = kind === T.Dimension && /^(?:ms|s)$/iu.test(unit);
    const calculated = kind === T.Function && !COLOR_FUNCTION.test(identifier);
    const auto = kind === T.Ident && /^auto$/iu.test(identifier);
    if (!timeValue && !calculated && !auto) {
      report('type-mismatch', 'Use a duration with ms or s, for example 0ms.');
    }
  }
}

function sourceLocations(css) {
  const endpoints = [
    0,
    ...Array.from(css.matchAll(/\r\n|[\n\r\f]/gu), (m) => m.index + m[0].length),
  ];
  return (offset) => {
    let low = 0;
    let high = endpoints.length;
    while (low + 1 < high) {
      const mid = (low + high) >>> 1;
      if (endpoints[mid] <= offset) low = mid;
      else high = mid;
    }
    return { line: low + 1, column: offset - endpoints[low] + 1 };
  };
}

function functionName(token) {
  return token?.[0] === T.Function ? tokenValue(token).toLowerCase() : '';
}

function argumentsOf(value) {
  const args = [];
  let depth = 0;
  let start = 1;
  for (let index = start; index < value.length - 1; index += 1) {
    const [kind] = value[index];
    if (kind === T.Function || kind === T.OpenParen) depth += 1;
    if (kind === T.CloseParen) depth -= 1;
    if (kind === T.Comma && depth === 0) {
      args.push(value.slice(start, index));
      start = index + 1;
    }
  }
  return [...args, value.slice(start, -1)];
}

// Only follow values established in this rule. Other selectors, stylesheets
// and runtime substitutions need the browser's cascade.
function resolveLocal(value, rule, scheme) {
  for (let depth = 0; value && depth < 32; depth += 1) {
    const [first, second] = value;
    const fn = functionName(first);
    if (fn === 'var' && second?.[0] === T.Ident) {
      value = rule.get(tokenValue(second))?.value;
    } else if (fn === 'light-dark') {
      value = argumentsOf(value)[scheme];
    } else {
      return value;
    }
  }
}

function isTranslucent(value) {
  const [first] = value ?? [];
  if (value?.length === 1) {
    if (first[0] === T.Ident) return /^transparent$/iu.test(tokenValue(first));
    if (first[0] === T.Hash) {
      const hex = tokenValue(first);
      return (
        /^(?:[\da-f]{4}|[\da-f]{8})$/iu.test(hex) &&
        !/^f+$/iu.test(hex.slice(hex.length === 4 ? -1 : -2))
      );
    }
  }
  const fn = functionName(first);
  if (!COLOR_FUNCTION.test(fn) || value?.at(-1)?.[0] !== T.CloseParen) return false;
  if (fn === 'color-mix') {
    const [, left, right] = argumentsOf(value);
    if (!left?.length || !right?.length) return false;
    return [left, right].some((stop, index) => {
      if (stop[0][0] !== T.Ident || !/^transparent$/iu.test(tokenValue(stop[0]))) return false;
      const ownWeight = stop.at(-1);
      const otherWeight = (index === 0 ? right : left).at(-1);
      return ownWeight[0] === T.Percentage
        ? tokenValue(ownWeight) > 0
        : otherWeight[0] !== T.Percentage || tokenValue(otherWeight) < 100;
    });
  }
  const alpha = value.at(-2);
  const separator = value.at(-3);
  const legacy = /^(?:rgb|hsl)a?$/u.test(fn) && value.length === 9 && separator?.[0] === T.Comma;
  if (!legacy && !(separator?.[0] === T.Delim && separator[1] === '/')) return false;
  if (alpha?.[0] === T.Percentage) return tokenValue(alpha) < 100;
  return alpha?.[0] === T.Number && tokenValue(alpha) < 1;
}

function tokenText(value) {
  return value.map((part) => part[1]).join('');
}

/** Check Kimen custom property declarations in CSS from this package version. */
export function checkTheme(css, { file = '<css>', theme } = {}) {
  const inventory = getInventory();
  const { tokens, modes, modeNames, floatingPanels, privateDefaults } = inventory;
  const design = theme === 'onmars' ? onmarsData() : null;
  const suggestions = new Map();
  const findings = [];
  const position = sourceLocations(css);
  const rules = new Map();
  let firstError;
  const report = (token, offset, code, fix, severity = 'error') => {
    findings.push({ code, severity, file, ...position(offset), token, fix });
  };
  visitDeclarations(
    css,
    modes,
    (token, value, offset, activeModes, context, important) => {
      if (!rules.has(context)) rules.set(context, new Map());
      const rule = rules.get(context);
      if (important || !rule.get(token)?.important) {
        rule.set(token, { value, offset, important, text: design ? tokenText(value) : undefined });
      }
      const add = (code, fix, severity) => report(token, offset, code, fix, severity);
      if (token.startsWith('--_ki-')) {
        const material3 =
          /^:root\[data-ki-theme=['"]material3['"]\],\[data-ki-theme=['"]material3['"]\]$/u.test(
            context.selectorText ?? '',
          );
        const expected =
          material3 && token === '--_ki-onmars'
            ? ''
            : material3 && token === '--_ki-material3'
              ? 'initial'
              : privateDefaults.get(token);
        if (important || expected !== tokenText(value)) {
          add('private-token', 'Private, not part of the contract. Use a public Kimen token.');
        }
        return;
      }
      if (!token.startsWith('--ki-')) return;
      const traits = tokens.get(token);
      if (traits === undefined) {
        if (!suggestions.has(token)) suggestions.set(token, suggest(token, tokens));
        add('unknown-token', suggestions.get(token));
        return;
      }
      checkValue(token, TOKEN_TYPES[traits & 3], value, add, inventory);
      const overridden = activeModes & (traits >>> 4);
      if (overridden !== 0) {
        const mode = modeNames.findLast((_, index) => overridden & (1 << index));
        const modeToken = `--ki-${mode}-${token.slice(5)}`;
        if (tokenText(value) !== `var(${modeToken})`) {
          add('mode-token', `Set ${modeToken} instead.`);
        }
      }
      if (traits & 4) {
        add(
          'unread-token',
          'Remove this override if your application does not read it.',
          'warning',
        );
      }
    },
    (offset) => {
      firstError = Math.min(firstError ?? offset, offset);
    },
  );
  const reportedActions = new Set();
  for (const rule of rules.values()) {
    if (design) checkOnmars(rule, design, reportedActions, report);
    for (const [token, { value, offset }] of rule) {
      if (!floatingPanels.has(token)) continue;
      const backdrop = rule.get(`${token.slice(0, -3)}-backdrop-filter`)?.value;
      const unblurred = [0, 1].some((scheme) => {
        const filter = resolveLocal(backdrop, rule, scheme);
        return (
          filter?.length === 1 &&
          filter[0][0] === T.Ident &&
          /^none$/iu.test(tokenValue(filter[0])) &&
          isTranslucent(resolveLocal(value, rule, scheme))
        );
      });
      if (unblurred) {
        report(
          token,
          offset,
          'unblurred-translucent-panel',
          'Use an opaque background or enable a backdrop filter.',
          'warning',
        );
      }
    }
  }
  if (firstError !== undefined) {
    findings.push({
      code: 'invalid-css',
      severity: 'error',
      file,
      ...position(firstError),
      fix: 'Correct the CSS syntax at this location.',
    });
  }
  return findings.sort((left, right) => left.line - right.line || left.column - right.column);
}
