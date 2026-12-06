import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  ENHANCED_BOUNDARY_RATIO,
  ENHANCED_TEXT_RATIO,
  evaluateContrastProfile,
  resolveColour,
  SEPARATOR_RATIO,
} from '../theme-checker/contrast-policy.mjs';
import { MIN_RATIO, NON_TEXT_MIN_RATIO } from '../theme-checker/contrast-roles.mjs';
import { assertAcyclicCustomProperties } from '../theme-checker/css-declarations.mjs';
import { themeRegistry } from '../style-dictionary.config.mjs';
import { selectScheme } from './theme-stylesheet.mjs';

export {
  compositeOver,
  contrastRatio,
  parseColor,
  relativeLuminance,
} from '../theme-checker/contrast-colors.mjs';
export {
  componentPairs,
  controlBoundaryCells,
  pageGraphicMarks,
  placeholderCells,
  ratioReadoutPairs,
} from '../theme-checker/contrast-roles.mjs';
export {
  chroma,
  currentMarkPairs,
  ENHANCED_BOUNDARY_RATIO,
  ENHANCED_FOCUS_RING_WIDTH_PX,
  ENHANCED_TEXT_RATIO,
  overlayRamps,
  resolveColour,
  resolveContrastPairs,
  separatorTokens,
  SEPARATOR_RATIO,
  splitToneFamilies,
  toneFamilies,
  toneInks,
} from '../theme-checker/contrast-policy.mjs';

// A theme is the default stylesheet plus, for an opt-in theme, the stylesheet of
// its overrides loaded after it — exactly what a consumer page loads.
const DEFAULT_STYLESHEET = new URL('../dist/css/tokens.css', import.meta.url);
const THEMES = Object.keys(themeRegistry).map((name) => ({
  name,
  stylesheets:
    name === 'onmars'
      ? [DEFAULT_STYLESHEET]
      : [DEFAULT_STYLESHEET, new URL(`../dist/css/tokens.${name}.css`, import.meta.url)],
}));
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//gu, '');
}

const IMPORTANT = /\s*!\s*important$/iu;

// An important declaration (a mode re-pointing a token, specs 043/044)
// outranks every normal one, whatever comes later: it is merged apart and
// applied last, as the cascade does.
function mergeDeclarations(target, declarations) {
  for (const [name, { value, important }] of declarations) {
    (important ? target.important : target.normal).set(name, value);
  }
}

function declarationsFromBlock(block) {
  const declarations = new Map();
  const declarationPattern = /(--[\w-]+)\s*:\s*([^;]+);/gu;

  for (const match of block.matchAll(declarationPattern)) {
    const value = match[2].trim();
    declarations.set(match[1], {
      value: value.replace(IMPORTANT, ''),
      important: IMPORTANT.test(value),
    });
  }

  return declarations;
}

// The value a token takes under a mode is a token of its own
// (`--ki-contrast-more-outline-control`), read only by the mode rule that
// re-points the token to it. It is an input, not a painted cell: fold it into
// the token it feeds, so every sweep below measures painted tokens alone, in
// the context where each value applies.
const MODE_VALUE = /^--ki-(?:contrast-more|reduced-transparency)-/u;

function foldModeValues(declarations) {
  const folded = new Map();
  for (const [name, value] of declarations) {
    if (!name.startsWith('--ki-') || MODE_VALUE.test(name)) continue;
    const reference = /^var\((--ki-[\w-]+)\)$/u.exec(value)?.[1];
    folded.set(
      name,
      reference !== undefined && MODE_VALUE.test(reference) ? declarations.get(reference) : value,
    );
  }
  return folded;
}

// Every token is declared once and a scheme-dependent one carries both values
// in `light-dark()`. Rules merge in source order, so a theme stylesheet
// concatenated after the default one overrides it, as it does in the cascade.
//
// Only TOP-LEVEL rules are read, and a mode rule (specs 043/044) only for the
// context it belongs to: the standard appearance never sees a mode's values,
// and a mode context (`activation`, the declaration that switches it on) sees
// every rule that declaration activates, in cascade order. The `@media` copy
// of each mode carries the same declarations as its declaration rule — the
// public token-surface gate holds the two equal — so it is skipped here.
// Density rules (spec 045) reassign only document-inherited sizes, never a
// colour: no context reads them.
const MODE_DECLARATION = /data-ki-(?:contrast|transparency|density)/u;

function topLevelRules(css) {
  const rules = [];
  let depth = 0;
  let start = 0;
  let opening = -1;
  for (let index = 0; index < css.length; index += 1) {
    if (css[index] === '{') {
      if (depth === 0) opening = index;
      depth += 1;
    } else if (css[index] === '}') {
      depth -= 1;
      if (depth === 0) {
        rules.push({
          prelude: css.slice(start, opening).trim(),
          body: css.slice(opening + 1, index),
        });
        start = index + 1;
      }
    }
  }
  return rules;
}

export function collectSchemeDeclarations(css, activation = null) {
  const merged = { normal: new Map(), important: new Map() };

  for (const { prelude, body } of topLevelRules(stripComments(css))) {
    if (prelude.startsWith('@')) continue;
    if (MODE_DECLARATION.test(prelude) && (activation === null || !prelude.includes(activation))) {
      continue;
    }
    mergeDeclarations(merged, declarationsFromBlock(body));
  }
  const effective = new Map([...merged.normal, ...merged.important]);
  assertAcyclicCustomProperties(effective, activation ?? 'default');
  const declarations = foldModeValues(effective);

  const forScheme = (branch) =>
    new Map([...declarations].map(([name, value]) => [name, selectScheme(value, branch)]));

  return {
    light: forScheme(0),
    dark: forScheme(1),
  };
}

const ONMARS_DARK_PRIMARY_SPLITS = ['rest', 'hover', 'active'].map(
  (state) => `--ki-button-primary-*-${state}-bg`,
);

// The contexts every theme is swept in: the standard appearance, then each
// mode, identified by the declaration that switches it on (specs 043/044).
// Every sweep above runs in every context — a mode may strengthen the
// standard appearance, never weaken it — and each mode adds its own.
export const CONTEXTS = [
  { name: 'standard', activation: null },
  { name: 'reduced-transparency', activation: "[data-ki-transparency='reduce']" },
  { name: 'contrast-more', activation: "[data-ki-contrast='more']" },
];

function shippedThemePolicy(theme, scheme, declarations) {
  const requiredSplits = new Set(
    theme === 'onmars' && scheme === 'dark' ? ONMARS_DARK_PRIMARY_SPLITS : [],
  );
  return {
    requiredSplits,
    exceptions: {
      allowToneSplit({ stem, lightFill, darkFill }) {
        return (
          requiredSplits.has(stem) &&
          lightFill.length === 1 &&
          lightFill.includes('neutral') &&
          darkFill.length === 2 &&
          darkFill.includes('success') &&
          darkFill.includes('danger') &&
          requiredSplits.delete(stem)
        );
      },
      skipOverlayRamp({ hover, active }) {
        return (
          theme === 'material3' &&
          [hover, active].every(
            (name) =>
              declarations.get(name) === 'var(--ki-surface-transparent)' &&
              resolveColour(name, declarations).a === 0,
          )
        );
      },
      // Spec 180 documents the printed/tabulated Material 3 light gold.
      skipChartMark: (name) => theme === 'material3' && scheme === 'light' && name === '5',
    },
  };
}

export function evaluateCss(theme, css) {
  const failures = [];
  const standard = collectSchemeDeclarations(css);

  for (const context of CONTEXTS) {
    const label = context.activation === null ? theme : `${theme}+${context.name}`;
    const schemes =
      context.activation === null ? standard : collectSchemeDeclarations(css, context.activation);

    for (const [scheme, declarations] of Object.entries(schemes)) {
      const { requiredSplits, exceptions } = shippedThemePolicy(theme, scheme, declarations);
      const profile = `${label}/${scheme}`;
      failures.push(
        ...evaluateContrastProfile({
          profile,
          declarations,
          standard: standard[scheme],
          mode: context.name,
          exceptions,
        }),
      );
      for (const stem of requiredSplits) {
        failures.push(
          `${profile} ${stem}: the onmars primary neutral must have a light fill while success and danger have dark fills`,
        );
      }
    }
  }

  return failures;
}

function evaluateStylesheet(theme, stylesheets) {
  return evaluateCss(
    theme,
    stylesheets.map((stylesheet) => readFileSync(stylesheet, 'utf8')).join('\n'),
  );
}

export function checkContrast() {
  const failures = [];

  for (const theme of THEMES) {
    const missing = theme.stylesheets.find((stylesheet) => !existsSync(stylesheet));

    if (missing !== undefined) {
      // A missing stylesheet is a failure, never a skip: FR-009 requires
      // every theme × scheme to be verified (clean-context review, round 1).
      failures.push(`${theme.name}: stylesheet missing at ${missing} — run the build first`);
      continue;
    }

    failures.push(...evaluateStylesheet(theme.name, theme.stylesheets));
  }

  return failures;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const failures = checkContrast();

  if (failures.length > 0) {
    console.error(
      `Contrast check failed. Text ${MIN_RATIO}:1, non-text control ${NON_TEXT_MIN_RATIO}:1 (WCAG 1.4.3/1.4.11); under more contrast neutral text ${ENHANCED_TEXT_RATIO}:1, control boundary ${ENHANCED_BOUNDARY_RATIO}:1, separator ${SEPARATOR_RATIO}:1.`,
    );
    for (const failure of failures) {
      console.error(`- ${failure}`);
    }
    process.exit(1);
  }

  console.log(
    `Contrast check passed in ${CONTEXTS.map((context) => context.name).join(', ')}. Text ${MIN_RATIO}:1, non-text control ${NON_TEXT_MIN_RATIO}:1 (WCAG 1.4.3/1.4.11); under more contrast neutral text ${ENHANCED_TEXT_RATIO}:1, control boundary ${ENHANCED_BOUNDARY_RATIO}:1, separator ${SEPARATOR_RATIO}:1.`,
  );
}
