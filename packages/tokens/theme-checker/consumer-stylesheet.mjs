import { tokenize, TokenType as T } from '@csstools/css-tokenizer';

import {
  DENSITIES,
  densityRules,
  modeReassignments,
  renderBaseStylesheet,
  selectScheme,
} from '../scripts/theme-stylesheet.mjs';
import { checkTheme } from './check-theme.mjs';
import { assertOpaqueBase, compositeOver, contrastRatio, parseColor } from './contrast-colors.mjs';
import {
  componentPairs,
  controlBoundaryCells,
  CONTRAST_PAIRS,
  DIAGRAM_MARK_PAIRS,
  DIAGRAM_TEXT_PAIRS,
  MIN_RATIO,
  MOBILE_NAV_STATE_PAIRS,
  MOBILE_NAV_TEXT_PAIRS,
  NON_TEXT_MIN_RATIO,
  pageGraphicMarks,
  placeholderCells,
  ratioReadoutPairs,
  stateWash,
} from './contrast-roles.mjs';
import { tokenValue } from './css-declarations.mjs';
import { consumerThemeData, SCHEMES } from './consumer-data.mjs';

const declaration = /^ {2}(--ki-[a-z0-9-]+): (.+);$/u;
const nameFromPath = (path) => `--${path.replaceAll('.', '-')}`;
const densityLevels = [...DENSITIES, 'default'];
const pageSurface = '--ki-surface-s0';
const baseSurface = '--ki-surface-base';
const pageSurfaces = [pageSurface, '--ki-surface-s1', '--ki-surface-s2'];

function contract() {
  const { publicPaths, inherited } = consumerThemeData();
  return { publicNames: new Set(publicPaths.map(nameFromPath)), inherited: new Set(inherited) };
}

function requireCoverage(declarations, expected, label) {
  const missing = [...expected].filter((name) => !declarations.has(name));
  if (missing.length) {
    throw new Error(
      `${label}: missing ${missing.length} public token(s): ${missing.slice(0, 8).join(', ')}`,
    );
  }
  for (const name of declarations.keys()) {
    if (!expected.has(name))
      throw new Error(`${label}: ${name} is outside the public token contract`);
  }
}

export function renderConsumerStylesheet(declarations, levels) {
  const { publicNames, inherited } = contract();
  requireCoverage(declarations, publicNames, 'theme');
  for (const { level, declarations: values } of levels) {
    requireCoverage(values, inherited, `density ${level}`);
    for (const [name, value] of values) {
      if (level === 'default' && value !== declarations.get(name)) {
        throw new Error(`density default must restore ${name}`);
      }
    }
  }
  return renderBaseStylesheet(declarations, {
    inherited,
    densities: densityRules(
      levels.filter(({ level }) => level !== 'default'),
      declarations,
    ),
    modes: modeReassignments(declarations),
  });
}

function block(css, selector) {
  const start = css.indexOf(`${selector} {\n`);
  if (start === -1) return [];
  const text = css
    .slice(start + selector.length + 3)
    .split('\n}', 1)[0]
    .trimEnd();
  return text.split('\n').map((line) => {
    const match = declaration.exec(line);
    if (!match)
      throw new Error(`Unsupported theme stylesheet format at ${selector.trim()}: ${line}`);
    return match.slice(1);
  });
}

function references(expression, name, declared) {
  // A custom property accepts a broad value grammar, but the closed graph
  // needs literal CSS or a single-target var(). Track balanced groups and
  // collect each reference from the tokenizer's decoded function/name.
  const tokens = tokenize({
    css: expression,
    onParseError() {
      throw new Error(`${name}: invalid CSS value ${expression}`);
    },
  }).filter(([kind]) => kind !== T.Whitespace && kind !== T.EOF);
  const stack = [];
  const parts = [];
  for (const [index, token] of tokens.entries()) {
    const [kind, spelling, start] = token;
    const value = tokenValue(token);
    if (kind === T.Function && value.toLowerCase() === 'var') {
      const target = tokenValue(tokens[index + 1]);
      if (target?.startsWith('--_ki-') || (target?.startsWith('--ki-') && !declared.has(target))) {
        throw new Error(`${name}: unknown or private Kimen token ${target}`);
      }
      if (
        !declared.has(target) ||
        tokens[index + 2]?.[0] !== T.CloseParen ||
        expression.slice(start, tokens[index + 2][3] + 1) !== `var(${target})`
      ) {
        throw new Error(`${name}: unresolved reference ${String(target)}`);
      }
      parts.push(target);
    }
    if (kind === T.Function && /^(?:env|attr)$/iu.test(value)) {
      throw new Error(`${name}: unresolved CSS function ${value}()`);
    }
    if (kind === T.Function || kind === T.OpenParen) stack.push(T.CloseParen);
    if (kind === T.OpenSquare) stack.push(T.CloseSquare);
    if (kind === T.CloseParen || kind === T.CloseSquare) {
      if (stack.pop() !== kind) throw new Error(`${name}: unbalanced CSS value ${expression}`);
    }
    if (
      [T.OpenCurly, T.CloseCurly, T.Semicolon, T.Comment, T.AtKeyword].includes(kind) ||
      (kind === T.Delim && spelling === '!')
    ) {
      throw new Error(`${name}: unsupported CSS value ${expression}`);
    }
  }
  if (stack.length || !tokens.length)
    throw new Error(`${name}: incomplete CSS value ${expression}`);
  return parts;
}

function resolver(declarations, scheme, profile) {
  const resolved = new Map();
  const active = new Set();
  const value = (name) => {
    if (resolved.has(name)) return resolved.get(name);
    if (active.has(name)) throw new Error(`${profile}: ${name} is part of a reference cycle`);
    active.add(name);
    const expression = selectScheme(declarations.get(name), scheme === 'dark' ? 1 : 0);
    const result = expression.replaceAll(/var\((--ki-[a-z0-9-]+)\)/gu, (_, target) =>
      value(target),
    );
    active.delete(name);
    resolved.set(name, result);
    return result;
  };
  return value;
}

function rolePairs(declarations) {
  const component = componentPairs(declarations);
  const icons = component.flatMap(({ surface }) => {
    const text = surface.replace(/-bg$/u, '-icon');
    return declarations.has(text) ? [{ text, surface, minRatio: NON_TEXT_MIN_RATIO }] : [];
  });
  return [
    ...CONTRAST_PAIRS,
    ...DIAGRAM_TEXT_PAIRS,
    ...DIAGRAM_MARK_PAIRS,
    ...MOBILE_NAV_TEXT_PAIRS,
    ...MOBILE_NAV_STATE_PAIRS,
    ...component,
    ...icons,
    ...placeholderCells(declarations).flatMap(({ placeholder: text, fills }) =>
      fills.map((surface) => ({ text, surface })),
    ),
    ...ratioReadoutPairs(declarations).map(({ indicator: text, track: surface }) => ({
      text,
      surface,
      minRatio: NON_TEXT_MIN_RATIO,
    })),
    ...pageGraphicMarks(declarations).map((text) => ({
      text,
      surface: pageSurface,
      minRatio: NON_TEXT_MIN_RATIO,
    })),
    ...pageSurfaces.map((surface) => ({
      text: '--ki-outline-control',
      surface,
      minRatio: NON_TEXT_MIN_RATIO,
    })),
  ];
}

function checkProfile(profile, scheme, declarations, pairs, boundaries, report) {
  const resolveValue = resolver(declarations, scheme, profile);
  for (const name of declarations.keys()) resolveValue(name);
  const color = (name) => {
    try {
      return parseColor(resolveValue(name));
    } catch (error) {
      throw new Error(`${profile}: ${name}: ${error.message}`, { cause: error });
    }
  };
  const rawBase = resolveValue(baseSurface);
  try {
    assertOpaqueBase(rawBase, profile);
  } catch (error) {
    report('theme-opacity', error.message);
    return;
  }
  const base = color(baseSurface);
  const page = compositeOver(color(pageSurface), base);
  const paintedPage = (name) => (name === pageSurface ? page : compositeOver(color(name), page));
  for (const { text, surface, component, minRatio = MIN_RATIO } of pairs) {
    const fill = color(surface);
    const ink = color(text);
    const backdrops =
      (component === 'link' || component === 'rating') && fill.a < 1 ? pageSurfaces : [pageSurface];
    for (const backdrop of backdrops) {
      const under = surface === pageSurface ? base : paintedPage(backdrop);
      const backdropFill = compositeOver(fill, under);
      const wash = stateWash(surface);
      const painted = wash === null ? backdropFill : compositeOver(color(wash), backdropFill);
      const ratio = contrastRatio(ink, painted);
      if (ratio < minRatio) {
        const via = backdrops.length > 1 ? ` over ${backdrop}` : '';
        report(
          'theme-contrast',
          `${profile}: ${text} on ${surface}${via}: ${Number(ratio.toFixed(4))}:1 (min ${minRatio}:1)`,
        );
      }
    }
  }
  for (const surface of pageSurfaces) {
    const backdrop = paintedPage(surface);
    for (const { stem, members } of boundaries) {
      const ratio = Math.max(...members.map((name) => contrastRatio(color(name), backdrop)));
      if (ratio < NON_TEXT_MIN_RATIO) {
        report(
          'theme-contrast',
          `${profile}: ${stem} boundary on ${surface}: ${Number(ratio.toFixed(4))}:1 (min ${NON_TEXT_MIN_RATIO}:1)`,
        );
      }
    }
  }
}

/** Verify the exact selectors, cascade, and roles that the compiler emits. */
export function checkConsumerStylesheet(css, file) {
  const { inherited } = contract();
  const contextual = block(css, ':root,\n:where([data-ki-theme])');
  const document = block(css, '\n:root');
  const declarations = new Map([...contextual, ...document]);
  const levels = densityLevels.map((level) => ({
    level,
    declarations: new Map(block(css, `[data-ki-density='${level}']`)),
  }));
  const rendered = renderConsumerStylesheet(declarations, levels);
  if (rendered.trimEnd() !== css.trimEnd()) {
    throw new Error('Unsupported theme stylesheet format. Check the CSS emitted by build-theme.');
  }
  const findings = checkTheme(css, { file }).filter(({ severity }) => severity === 'error');
  if (findings.length) return findings;
  const validate = (name, value) => references(value, name, declarations);
  for (const [name, value] of declarations) {
    const targets = validate(name, value);
    if (targets.some((target) => inherited.has(target))) {
      throw new Error(`${name} reads a document-inherited density token`);
    }
  }
  for (const { declarations: values } of levels) {
    for (const [name, value] of values) {
      if (validate(name, value).length) throw new Error(`${name}: density values must be resolved`);
    }
  }

  const errors = new Map();
  const report = (code, fix) =>
    errors.set(fix, { code, severity: 'error', file, line: 1, column: 1, fix });
  const modes = modeReassignments(declarations);
  const pairs = rolePairs(declarations);
  const boundaries = controlBoundaryCells(declarations);
  for (const scheme of SCHEMES) {
    checkProfile(`${scheme}/default`, scheme, declarations, pairs, boundaries, report);
    for (const { mode } of modes) {
      const active = modes.filter(({ mode: item }) =>
        item.activations.includes(mode.activations[0]),
      );
      const effective = new Map([
        ...declarations,
        ...active.flatMap(({ declarations: values }) => [...values]),
      ]);
      checkProfile(`${scheme}/${mode.name}`, scheme, effective, pairs, boundaries, report);
    }
  }
  return [...errors.values()];
}
