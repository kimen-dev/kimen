// Spec 166: which tokens go in the core sheet and which in each tag's sheet.
// Pure functions over name -> expression maps; ../build.mjs supplies the
// Style Dictionary sources and the component usage, and writes the files.
//
// A token belongs to a COMPONENT SOURCE when its base definition lives in
// `tokens/component/<name>.tokens.json`. The file name identifies the source
// unless the token declares a narrower stylesheet group. Typography, palette and
// other shared tokens can also opt into a sheet group. A tag carries its own
// source and those of the tags it renders. From other sources it carries only
// the names it reads, followed by their aliases across themes and modes.

const COMPONENT_SOURCE =
  /(?:^|\/)tokens\/component\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\.([a-z0-9]+(?:-[a-z0-9]+)*))?\.tokens\.json$/u;
const REFERENCE = /var\(\s*(--_?ki-[a-z0-9-]+)\s*[,)]/gu;

export function componentTokenSource(filePath) {
  const match = COMPONENT_SOURCE.exec(String(filePath).replaceAll('\\', '/'));
  return match && { component: match[1], theme: match[2] };
}

/** The component source a token file path belongs to, or null for the core. */
export function componentSourceOf(filePath) {
  return componentTokenSource(filePath)?.component ?? null;
}

/** A foundation token: carried by the full sheet only (spec 166 D1). */
export function isFoundation(name) {
  return name.startsWith('--ki-foundation-');
}

/**
 * The foundations the full sheet still declares: the onmars v1 glass images
 * a page selects to keep the legacy dialog and tooltip colours (spec 062 S4,
 * docs/migrations/deprecated-tokens.md), until their stops are removed at
 * 1.0.0. Every other foundation is private: no sheet declares it, and a theme
 * that reads one carries its expression instead (approved by the founder on
 * 2026-11-26 with the weight report's step 2).
 */
export const PUBLISHED_FOUNDATIONS = Object.freeze([
  '--ki-foundation-onmars-v1-dialog-bg-image',
  '--ki-foundation-onmars-v1-tooltip-arrow-end',
  '--ki-foundation-onmars-v1-tooltip-arrow-start',
  '--ki-foundation-onmars-v1-tooltip-bg-image',
]);

/** A foundation no sheet declares: every one but the published ones. */
export function isPrivateFoundationToken(name) {
  return isFoundation(name) && !PUBLISHED_FOUNDATIONS.includes(name);
}

/**
 * `declarations` with every `var()` of a name `expand` accepts replaced by
 * that name's expression in `source`, followed through the names it reads in
 * turn. A theme that must not read a token keeps its value this way, literal
 * or not. A cycle, or a name `source` lacks, fails.
 */
export function expandReferences(declarations, source, expand) {
  const expanded = new Map();
  const expansionOf = (name, path) => {
    if (expanded.has(name)) return expanded.get(name);
    if (path.includes(name)) throw new Error(`${[...path, name].join(' -> ')} is a cycle`);
    if (!source.has(name)) throw new Error(`${path.at(-1)} reads ${name}, which is not declared`);
    const expression = substitute(source.get(name), [...path, name]);
    expanded.set(name, expression);
    return expression;
  };
  const substitute = (expression, path) =>
    expression.replaceAll(/var\((--[a-z0-9-]+)\)/gu, (part, name) =>
      expand(name) ? expansionOf(name, path) : part,
    );
  return new Map(
    [...declarations].map(([name, expression]) => [name, substitute(expression, [name])]),
  );
}

const referencesOf = (expression) => [...expression.matchAll(REFERENCE)].map((match) => match[1]);

/**
 * Component token names needed by each tag. The usage map includes explicit
 * composition dependencies as well as tags detected in the component source.
 */
export function tagTokens({ usage, sourceOf, expressions }) {
  const sources = new Map();
  for (const [name, source] of sourceOf) {
    if (!sources.has(source)) sources.set(source, []);
    sources.get(source).push(name);
  }
  const names = [...sourceOf.keys()];

  const aliases = new Map();
  for (const composition of expressions) {
    for (const [name, expression] of composition) {
      if (!sourceOf.has(name)) continue;
      if (!aliases.has(name)) aliases.set(name, new Set());
      for (const target of referencesOf(expression)) {
        if (sourceOf.has(target)) aliases.get(name).add(target);
      }
    }
  }

  return new Map(
    [...usage.keys()].sort().map((tag) => {
      const tokens = new Set();
      const rendered = new Set([tag]);
      for (const current of rendered) {
        const entry = usage.get(current);
        if (!entry) throw new Error(`a component renders ${current}, which is not one`);
        for (const dependency of entry.renders) rendered.add(dependency);
        for (const name of sources.get(current.slice(3)) ?? []) tokens.add(name);
        for (const token of entry.tokens) {
          if (token.endsWith('-')) {
            for (const name of names) if (name.startsWith(token)) tokens.add(name);
          } else if (sourceOf.has(token)) tokens.add(token);
        }
      }
      for (const name of tokens) {
        for (const alias of aliases.get(name) ?? []) tokens.add(alias);
      }
      return [tag, tokens];
    }),
  );
}

/** The declarations of `declarations` whose names `keep` accepts, in order. */
export function pick(declarations, keep) {
  return new Map([...declarations].filter(([name]) => keep(name)));
}

/** The modes, each limited to the tokens `keep` accepts. */
export function pickModes(modes, keep) {
  return modes.map(({ mode, declarations }) => ({ mode, declarations: pick(declarations, keep) }));
}

/** Every custom property a rendered sheet reads that `declared` lacks. */
export function unresolvedReferences(css, declared) {
  return [...new Set([...css.matchAll(REFERENCE)].map((match) => match[1]))].filter(
    (name) => !declared.has(name),
  );
}

/** Every custom property a rendered sheet declares. */
export function declaredNames(css) {
  return new Set([...css.matchAll(/^\s*(--_?ki-[a-z0-9-]+):/gmu)].map((match) => match[1]));
}
