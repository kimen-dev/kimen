import { tokenize, TokenType as T } from '@csstools/css-tokenizer';

import {
  DENSITIES,
  densityRules,
  modeReassignments,
  renderBaseStylesheet,
  selectScheme,
} from '../scripts/theme-stylesheet.mjs';
import { checkTheme } from './checker.mjs';
import { assertOpaqueBase } from './contrast-colors.mjs';
import { evaluateContrastProfile } from './contrast-policy.mjs';
import { tokenValue } from './css-declarations.mjs';
import { consumerThemeData, SCHEMES } from './consumer-data.mjs';

const declaration = /^ {2}(--ki-[a-z0-9-]+): (.+);$/u;
const nameFromPath = (path) => `--${path.replaceAll('.', '-')}`;
const densityLevels = [...DENSITIES, 'default'];

function contract() {
  const { publicPaths, inherited } = consumerThemeData();
  return { publicNames: new Set(publicPaths.map(nameFromPath)), inherited: new Set(inherited) };
}

function requireCoverage(declarations, expected, label, remedy = '') {
  const missing = [...expected].filter((name) => !declarations.has(name));
  if (missing.length) {
    throw new Error(
      `${label}: missing ${missing.length} public token(s): ${missing.slice(0, 8).join(', ')}${remedy}`,
    );
  }
  for (const name of declarations.keys()) {
    if (!expected.has(name))
      throw new Error(`${label}: ${name} is outside the public token contract`);
  }
}

function stylesheetOptions(declarations, levels, remedy) {
  const { publicNames, inherited } = contract();
  requireCoverage(declarations, publicNames, 'theme', remedy);
  for (const { level, declarations: values } of levels) {
    requireCoverage(values, inherited, `density ${level}`);
    for (const [name, value] of values) {
      if (level === 'default' && value !== declarations.get(name)) {
        throw new Error(`density default must restore ${name}`);
      }
    }
  }
  return {
    inherited,
    densities: densityRules(
      levels.filter(({ level }) => level !== 'default'),
      declarations,
    ),
    modes: modeReassignments(declarations),
  };
}

export function renderConsumerStylesheet(declarations, levels) {
  return renderBaseStylesheet(declarations, stylesheetOptions(declarations, levels));
}

// Only the compiler's output can be checked: Kimen's own sheets carry several
// themes and component layers, and are checked before each release.
const formatHelp =
  'check-theme --contrast reads the CSS that kimen-tokens build-theme writes, before ' +
  "bundling or minifying. To start from Kimen's default theme, compile your theme " +
  'with "base": "onmars".';

// Said only on the --contrast path, where a partial override is a likely input.
const partialThemeHelp =
  '. --contrast checks a complete theme. For a partial override of onmars, run ' +
  'check-theme without --contrast, or compile DTCG sources with "base": "onmars" ' +
  'through build-theme.';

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
      throw new Error(
        `Unsupported theme stylesheet format at ${selector.replaceAll(/\s+/gu, ' ').trim()}. ${formatHelp}`,
      );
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

function resolveProfile(declarations, scheme, profile) {
  const value = resolver(declarations, scheme, profile);
  return new Map([...declarations.keys()].map((name) => [name, value(name)]));
}

/** Verify the exact selectors, cascade, and roles that the compiler emits. */
export function checkConsumerStylesheet(css, file, verifyProfile, originOf) {
  const { inherited } = contract();
  const contextual = block(css, ':root,\n:where([data-ki-theme])');
  const document = block(css, '\n:root');
  const declarations = new Map([...contextual, ...document]);
  const levels = densityLevels.map((level) => ({
    level,
    declarations: new Map(block(css, `[data-ki-density='${level}']`)),
  }));
  const options = stylesheetOptions(declarations, levels, partialThemeHelp);
  const rendered = renderBaseStylesheet(declarations, options);
  if (rendered.trimEnd() !== css.trimEnd()) {
    throw new Error(`Unsupported theme stylesheet format. ${formatHelp}`);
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
  const { modes } = options;
  const forPolicy = (values) =>
    new Map(
      [...values].filter(
        ([name]) => !modes.some(({ mode }) => name.startsWith(`--ki-${mode.name}-`)),
      ),
    );
  const checked = [];
  for (const scheme of SCHEMES) {
    const standard = resolveProfile(declarations, scheme, `${scheme}/default`);
    const standardPolicy = forPolicy(standard);
    for (const mode of [undefined, ...modes.map((entry) => entry.mode)]) {
      const modeName = mode?.name ?? 'default';
      const profile = `${scheme}/${modeName}`;
      const active = modes.filter(({ mode: item }) =>
        item.activations.includes(mode?.activations[0]),
      );
      const effective =
        mode === undefined
          ? standard
          : resolveProfile(
              new Map([
                ...declarations,
                ...active.flatMap(({ declarations: values }) => [...values]),
              ]),
              scheme,
              profile,
            );
      try {
        assertOpaqueBase(effective.get('--ki-surface-base'), profile);
      } catch (error) {
        report('theme-opacity', error.message);
        continue;
      }
      for (const failure of evaluateContrastProfile({
        profile,
        declarations: forPolicy(effective),
        standard: standardPolicy,
        scheme,
        mode: mode?.name ?? 'standard',
        explain: true,
        origin: originOf?.(scheme),
      }))
        report('theme-contrast', failure);
      if (verifyProfile) checked.push({ scheme, modeName, effective });
    }
  }
  if (errors.size === 0) {
    for (const { scheme, modeName, effective } of checked) {
      for (const { level, declarations: density } of levels) {
        const values = new Map(effective);
        for (const [name, value] of density) {
          values.set(name, selectScheme(value, scheme === 'dark' ? 1 : 0));
        }
        verifyProfile(`${scheme}/${level}/${modeName}`, values);
      }
    }
  }
  return [...errors.values()];
}
