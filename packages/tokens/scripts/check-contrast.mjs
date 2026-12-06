import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  compositeOver,
  contrastRatio,
  parseColor,
  relativeLuminance,
} from '../theme-checker/contrast-colors.mjs';
import {
  componentPairs,
  placeholderCells,
  controlBoundaryCells,
  ratioReadoutPairs,
  pageGraphicMarks,
  stateWash,
  CONTRAST_PAIRS,
  DIAGRAM_MARK_PAIRS,
  DIAGRAM_TEXT_PAIRS,
  FAB_STATE_BG,
  MIN_RATIO,
  MOBILE_NAV_STATE_PAIRS,
  MOBILE_NAV_TEXT_PAIRS,
  NON_TEXT_MIN_RATIO,
  MARK_ROLE,
} from '../theme-checker/contrast-roles.mjs';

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

import { selectScheme } from './theme-stylesheet.mjs';
import { themeRegistry } from '../style-dictionary.config.mjs';

const baseThemeName = (label) => label.split('+', 1)[0];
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
// Keep near-threshold failures legible and leave comparisons at full precision.
const formatRatio = (ratio) => Number(ratio.toFixed(4));

export function resolveContrastPairs() {
  return CONTRAST_PAIRS;
}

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
  const declarationPattern = /(--ki-[\w-]+)\s*:\s*([^;]+);/gu;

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
    if (MODE_VALUE.test(name)) continue;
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
  const declarations = foldModeValues(new Map([...merged.normal, ...merged.important]));

  const forScheme = (branch) =>
    new Map([...declarations].map(([name, value]) => [name, selectScheme(value, branch)]));

  return {
    light: forScheme(0),
    dark: forScheme(1),
  };
}

function resolveCustomProperty(name, declarations, seen = new Set()) {
  if (seen.has(name)) {
    throw new Error(`Circular token reference: ${[...seen, name].join(' -> ')}`);
  }

  const raw = declarations.get(name);

  if (!raw) {
    throw new Error(`Missing token ${name}`);
  }

  const reference = raw.match(/^var\((--ki-[\w-]+)\)$/u);

  if (!reference) {
    // A colour mix reads its ramp step where it is declared: substitute it,
    // as the browser does, so a theme's own step is the one measured.
    return raw.startsWith('color-mix(')
      ? raw.replaceAll(/var\((--ki-[\w-]+)\)/gu, (_, inner) =>
          resolveCustomProperty(inner, declarations, new Set([...seen, name])),
        )
      : raw;
  }

  return resolveCustomProperty(reference[1], declarations, new Set([...seen, name]));
}

/** The colour a token resolves to in one context's declarations. */
export function resolveColour(name, declarations) {
  return parseColor(resolveCustomProperty(name, declarations));
}

// Component-layer sweep: every interactive fg/bg cell of a component matrix
// must clear AA in every theme x scheme. Disabled cells are exempt
// (WCAG 1.4.3). Added after the 002-ki-button clean-context review found
// dark-scheme failures the 4 hardcoded pairs could not see (incident-to-gate
// rule).
//
// GENERIC by construction (was per-component and silently ignored every new
// matrix — Codex review of 003/016): any `--ki-<component>-…-bg` whose name is
// NOT a semantic/primitive layer, paired with its `-fg` sibling when one
// exists. New adjacent component pairs are swept automatically.
// Disabled cells are excluded (exempt), as are `-bg` tokens with no `-fg`
// counterpart (non-text affordances measured elsewhere, not a text pair).
// The canary: button is the foundational component and is always present, so a
// zero-button sweep means the naming convention drifted (the old zero-length
// guard is defeated once any other component contributes a pair).
const CANARY_COMPONENT = 'button';

function sweepPlaceholders(theme, scheme, declarations, minRatio = MIN_RATIO) {
  const failures = [];
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));
  const cells = placeholderCells(declarations);

  // The canary: ki-input is always present and always has a placeholder, so a
  // zero-length derivation means the naming convention drifted.
  if (cells.length === 0) {
    failures.push(
      `${theme}/${scheme}: no placeholder cells derived — the token naming convention drifted`,
    );
  }

  for (const cell of cells) {
    if (cell.fills.length === 0) {
      failures.push(
        `${theme}/${scheme} ${cell.placeholder}: a placeholder with no field fill to be read against`,
      );
      continue;
    }

    const text = parseColor(resolveCustomProperty(cell.placeholder, declarations));

    for (const fillName of cell.fills) {
      const rawFill = parseColor(resolveCustomProperty(fillName, declarations));
      const fill = rawFill.a < 1 ? compositeOver(rawFill, page) : rawFill;
      const ratio = contrastRatio(text, fill);

      if (ratio < minRatio) {
        failures.push(
          `${theme}/${scheme} ${cell.placeholder} on ${fillName}: ${formatRatio(ratio)} (min ${minRatio})`,
        );
      }
    }
  }

  return failures;
}

// WCAG 1.4.11 — the control-boundary sweep.
//
// A control that can be EMPTY carries no label inside its own box, so the box
// IS the only thing that identifies the component: an unfilled text field with
// no visible edge is not perceivable as a text field. For those components the
// strongest of {fill, boundary} must clear 3:1 against every page surface the
// control can sit on.
//
// Components whose identity is carried by their own label — button, badge,
// tab, alert, tooltip — are deliberately out of scope. A ghost button is
// *supposed* to be invisible until hover; its `-fg`/`-bg` pair is already
// swept at 4.5:1 by componentPairs() above.
const CONTROL_PAGE_SURFACES = ['--ki-surface-s0', '--ki-surface-s1', '--ki-surface-s2'];

// The assertion a bar-shaped readout actually needs: its filled part must be
// readable against its unfilled part, because the boundary between them IS the
// value. Held to 1.4.11's 3:1, like any other non-text state indicator.
//
// DERIVED, not listed. A hardcoded per-component table is precisely what this
// file was rescued from twice (see componentPairs above: "was per-component and
// silently ignored every new matrix"). Any component publishing BOTH an
// indicator and a track is a bar-shaped readout and is swept automatically.
// Today that derives to --ki-progress alone, so the measured set is unchanged —
// but a renamed token becomes a named canary failure instead of an obscure
// `Missing token` throw, and the next slider or meter arrives already covered.
function sweepRatioReadouts(theme, scheme, declarations) {
  const failures = [];
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));
  const pairs = ratioReadoutPairs(declarations);

  // The canary: ki-progress is the only bar-shaped readout in the inventory and
  // is always present, so a zero-length derivation means the naming convention
  // drifted, not that the library stopped having one.
  if (pairs.length === 0) {
    failures.push(
      `${theme}/${scheme}: no indicator/track readout pairs derived — the token naming convention drifted`,
    );
  }

  for (const pair of pairs) {
    const rawTrack = parseColor(resolveCustomProperty(pair.track, declarations));
    const rawIndicator = parseColor(resolveCustomProperty(pair.indicator, declarations));
    const track = rawTrack.a < 1 ? compositeOver(rawTrack, page) : rawTrack;
    const indicator = rawIndicator.a < 1 ? compositeOver(rawIndicator, track) : rawIndicator;
    const ratio = contrastRatio(indicator, track);

    if (ratio < NON_TEXT_MIN_RATIO) {
      failures.push(
        `${theme}/${scheme} ${pair.indicator} on ${pair.track}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
      );
    }
  }

  return failures;
}

// A mark with a "current" state — the pager dot of the slide on screen — must
// stay distinguishable from its resting siblings. Where a theme changes its
// shape (the onmars elongated pill) the shape carries the state. Where a theme
// draws it in the resting mark's own box (material3's uniform circles) colour
// is all that is left, and two colours tell a state apart only when they are
// 3:1 from each other (WCAG 1.4.1; spec 024 FR-012 names this gate for it).
const CURRENT_ROLE = '-current-color';
const BOX_AXES = ['inline-size', 'block-size'];

export function currentMarkPairs(declarations) {
  return pageGraphicMarks(declarations)
    .filter((name) => name.endsWith(CURRENT_ROLE))
    .map((current) => {
      const stem = current.slice(0, current.length - CURRENT_ROLE.length);
      return {
        current,
        resting: `${stem}${MARK_ROLE}`,
        colourAlone: BOX_AXES.every(
          (axis) =>
            resolveCustomProperty(`${stem}-current-${axis}`, declarations) ===
            resolveCustomProperty(`${stem}-${axis}`, declarations),
        ),
      };
    });
}

function sweepPageGraphics(theme, scheme, declarations) {
  const failures = [];
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));
  const painted = (name) => {
    const raw = parseColor(resolveCustomProperty(name, declarations));
    return raw.a < 1 ? compositeOver(raw, page) : raw;
  };
  const marks = pageGraphicMarks(declarations);

  // The canary: ki-status is always present, so a zero-length derivation means
  // the naming convention drifted, not that the library stopped having marks.
  if (marks.length === 0) {
    failures.push(
      `${theme}/${scheme}: no page-graphic marks derived — the token naming convention drifted`,
    );
  }

  for (const mark of marks) {
    const ratio = contrastRatio(painted(mark), page);

    if (ratio < NON_TEXT_MIN_RATIO) {
      failures.push(
        `${theme}/${scheme} ${mark} on --ki-surface-s0: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
      );
    }
  }

  for (const pair of currentMarkPairs(declarations)) {
    if (!pair.colourAlone) {
      continue;
    }
    const ratio = contrastRatio(painted(pair.current), painted(pair.resting));

    if (ratio < NON_TEXT_MIN_RATIO) {
      failures.push(
        `${theme}/${scheme} ${pair.current} against ${pair.resting}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO}; colour is all that marks the current one)`,
      );
    }
  }

  return failures;
}

// WCAG 1.4.3 — the tone-ink sweep.
//
// `--ki-text-<tone>-high-em` is text: the ink a tone is written in on the page
// (the message under an invalid field) and the ink a component borrows for a
// tone mark (the ki-status warning dot). The fixed table above only ever listed
// the neutral ink, so nothing read the others against the page. A theme whose
// dark mode never chose its info and warning inks kept the light scheme's dark
// ones — 2.14:1 and 3.33:1 on the material3 dark page — and the gate was green.
//
// DERIVED from the names, like every sweep here: every high-emphasis ink the
// semantic layer publishes. A tone added tomorrow is swept the day it appears.
const TONE_INK = /^--ki-text-[a-z]+-high-em$/u;

export function toneInks(declarations) {
  return [...declarations.keys()].filter((name) => TONE_INK.test(name));
}

function sweepToneInks(theme, scheme, declarations) {
  const failures = [];
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));
  const inks = toneInks(declarations);

  // The canary: the danger ink is always present, so a zero-length derivation
  // means the naming convention drifted.
  if (inks.length === 0) {
    failures.push(`${theme}/${scheme}: no tone inks derived — the token naming convention drifted`);
  }

  for (const ink of inks) {
    const ratio = contrastRatio(parseColor(resolveCustomProperty(ink, declarations)), page);

    if (ratio < MIN_RATIO) {
      failures.push(
        `${theme}/${scheme} ${ink} on --ki-surface-s0: ${formatRatio(ratio)} (min ${MIN_RATIO})`,
      );
    }
  }

  return failures;
}

// The tone family.
//
// A component that comes in tones — a badge, an alert, a button — is ONE
// surface in several colours. Within a scheme its tones normally share a
// polarity: light ink on a dark fill, or dark ink on a light one. The
// material3 dark badge kept light info and warning chips (15.6:1 and 18.3:1
// against the page) beside dark neutral, success and danger ones; each pair
// cleared 4.5:1 on its own, so the text sweep had nothing to say.
//
// DERIVED from the text cells of componentPairs(): cells whose names differ
// only in the tone segment are siblings. The tone vocabulary is the one thing
// listed — it states what a tone IS, the `tone` prop's own values.
const TONE_SEGMENTS = new Set(['neutral', 'success', 'danger', 'info', 'warning']);
const ONMARS_DARK_PRIMARY_SPLITS = ['rest', 'hover', 'active'].map(
  (state) => `--ki-button-primary-*-${state}-bg`,
);

export function toneFamilies(declarations) {
  const families = new Map();

  for (const pair of componentPairs(declarations)) {
    const segments = pair.surface.split('-');
    const index = segments.findIndex((segment) => TONE_SEGMENTS.has(segment));
    if (index === -1) {
      continue;
    }
    const stem = segments.with(index, '*').join('-');
    const family = families.get(stem) ?? { stem, cells: [] };
    family.cells.push({ tone: segments[index], text: pair.text, surface: pair.surface });
    families.set(stem, family);
  }

  return [...families.values()].filter((family) => family.cells.length > 1);
}

/** The tone families whose tones do not all paint the same polarity. */
export function splitToneFamilies(declarations) {
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));

  return toneFamilies(declarations)
    .map((family) => {
      const lightFill = [];
      const darkFill = [];
      for (const cell of family.cells) {
        // A translucent fill is whatever it is painted over, and translucent
        // ink whatever it is written on: composite both before comparing.
        const rawFill = parseColor(resolveCustomProperty(cell.surface, declarations));
        const fill = rawFill.a < 1 ? compositeOver(rawFill, page) : rawFill;
        const rawInk = parseColor(resolveCustomProperty(cell.text, declarations));
        const ink = rawInk.a < 1 ? compositeOver(rawInk, fill) : rawInk;
        (relativeLuminance(fill) > relativeLuminance(ink) ? lightFill : darkFill).push(cell.tone);
      }
      return { stem: family.stem, lightFill, darkFill };
    })
    .filter((family) => family.lightFill.length > 0 && family.darkFill.length > 0);
}

function sweepToneFamilies(theme, scheme, declarations) {
  const failures = [];
  // Calma intentionally uses an inverse neutral primary and keeps both
  // chromatic tones dark. Require that exact pairing in every dark mode.
  const requiredSplits = new Set(
    baseThemeName(theme) === 'onmars' && scheme === 'dark' ? ONMARS_DARK_PRIMARY_SPLITS : [],
  );

  // The canary: ki-badge always comes in tones, so a zero-length derivation
  // means the naming convention drifted.
  if (toneFamilies(declarations).length === 0) {
    failures.push(
      `${theme}/${scheme}: no tone families derived — the token naming convention drifted`,
    );
  }

  for (const family of splitToneFamilies(declarations)) {
    if (
      requiredSplits.has(family.stem) &&
      family.lightFill.length === 1 &&
      family.lightFill.includes('neutral') &&
      family.darkFill.length === 2 &&
      family.darkFill.includes('success') &&
      family.darkFill.includes('danger')
    ) {
      requiredSplits.delete(family.stem);
      continue;
    }
    failures.push(
      `${theme}/${scheme} ${family.stem}: ${family.lightFill.join(', ')} paint dark ink on a light fill where ${family.darkFill.join(', ')} paint light ink on a dark one — a tone resolved in the other colour scheme`,
    );
  }
  for (const stem of requiredSplits) {
    failures.push(
      `${theme}/${scheme} ${stem}: the onmars primary neutral must have a light fill while success and danger have dark fills`,
    );
  }

  return failures;
}

// The interaction ramp.
//
// Pressed has one job: to read as MORE engaged than hover. A pressed wash
// weaker than the hover wash — or washing the other way — is the "un-hover on
// press" that the onmars theme carried until the pressed rederivation, and it
// survived in the alternate theme because a theme that overrides hover and not
// active inherits the two halves from different places. Derived from the token
// names, so a variant that grows an overlay pair is swept the day it appears.
const OVERLAY_ROLE = /-(hover|active)-overlay$/u;

const REST_FILL_SUFFIX = '-rest-bg';
const TONE_SEGMENT = /^[a-z0-9]+$/u;

/**
 * Is `name` a rest fill under `stem` — the stem's own, or one tone segment
 * below it?
 *
 * Compared as strings rather than through a pattern built from `stem`. The
 * stem is cut from a name the sweep read out of the stylesheet, so it is not
 * a shape this file gets to choose: a regex metacharacter in it would stop
 * meaning itself and start matching any character, pooling a neighbouring
 * stem's fill into a ramp that never washed it.
 */
function isRestFillOf(stem, name) {
  if (name.length < stem.length + REST_FILL_SUFFIX.length) {
    return false;
  }
  if (!name.startsWith(stem) || !name.endsWith(REST_FILL_SUFFIX)) {
    return false;
  }
  const tone = name.slice(stem.length, name.length - REST_FILL_SUFFIX.length);
  return tone === '' || (tone.startsWith('-') && TONE_SEGMENT.test(tone.slice(1)));
}

export function overlayRamps(declarations) {
  const stems = new Map();

  for (const name of declarations.keys()) {
    const role = name.match(OVERLAY_ROLE);
    const component = name.match(/^--ki-([a-z][a-z0-9-]*?)-/u);
    if (role === null || component === null) {
      continue;
    }
    const stem = name.slice(0, name.length - role[0].length);
    const entry = stems.get(stem) ?? { stem };
    entry[role[1]] = name;
    stems.set(stem, entry);
  }

  return [...stems.values()]
    .filter((entry) => entry.hover !== undefined && entry.active !== undefined)
    .map((entry) => ({
      ...entry,
      // The overlay is tone-independent; the fill it washes is not. Every rest
      // fill under the same stem is a surface this pair has to work over.
      fills: [...declarations.keys()].filter(
        (name) => name === `${entry.stem}-bg` || isRestFillOf(entry.stem, name),
      ),
    }));
}

function sweepOverlayRamps(theme, scheme, declarations) {
  const failures = [];
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));
  const ramps = overlayRamps(declarations);

  if (ramps.length === 0) {
    failures.push(
      `${theme}/${scheme}: no hover/active overlay pairs derived — the token naming convention drifted`,
    );
  }

  for (const ramp of ramps) {
    const hover = parseColor(resolveCustomProperty(ramp.hover, declarations));
    const active = parseColor(resolveCustomProperty(ramp.active, declarations));

    if (ramp.fills.length === 0) {
      failures.push(`${theme}/${scheme} ${ramp.stem}: an overlay pair with no rest fill to wash`);
      continue;
    }

    // The reference theme can explicitly turn off both washes to preserve its original paint.
    if (
      baseThemeName(theme) === 'material3' &&
      [ramp.hover, ramp.active].every(
        (name) => declarations.get(name) === 'var(--ki-surface-transparent)',
      ) &&
      hover.a === 0 &&
      active.a === 0
    )
      continue;

    for (const fillName of ramp.fills) {
      const rawFill = parseColor(resolveCustomProperty(fillName, declarations));
      const fill = rawFill.a < 1 ? compositeOver(rawFill, page) : rawFill;
      const rest = relativeLuminance(fill);
      const hovered = relativeLuminance(compositeOver(hover, fill)) - rest;
      const pressed = relativeLuminance(compositeOver(active, fill)) - rest;

      if (hovered !== 0 && Math.sign(pressed) !== Math.sign(hovered)) {
        failures.push(
          `${theme}/${scheme} ${ramp.active} over ${fillName}: washes ${pressed > 0 ? 'lighter' : 'darker'} where ${ramp.hover} washes ${hovered > 0 ? 'lighter' : 'darker'} — pressed reverses hover`,
        );
        continue;
      }
      if (Math.abs(pressed) <= Math.abs(hovered)) {
        failures.push(
          `${theme}/${scheme} ${ramp.active} over ${fillName}: moves the fill by ${Math.abs(pressed).toFixed(4)} where ${ramp.hover} moves it by ${Math.abs(hovered).toFixed(4)} — pressed is not a step beyond hover`,
        );
      }
    }
  }

  return failures;
}

function sweepControlBoundaries(theme, scheme, declarations, minRatio = NON_TEXT_MIN_RATIO) {
  const failures = [];

  for (const surfaceName of CONTROL_PAGE_SURFACES) {
    const page = parseColor(resolveCustomProperty(surfaceName, declarations));

    for (const cell of controlBoundaryCells(declarations)) {
      let best = 0;
      let via = null;

      for (const member of cell.members) {
        const raw = parseColor(resolveCustomProperty(member, declarations));
        const opaque = raw.a < 1 ? compositeOver(raw, page) : raw;
        const ratio = contrastRatio(opaque, page);
        if (ratio > best) {
          best = ratio;
          via = member;
        }
      }

      if (best < minRatio) {
        failures.push(
          `${theme}/${scheme} ${cell.stem} on ${surfaceName}: ${formatRatio(best)} (min ${minRatio}, strongest edge ${via})`,
        );
      }
    }
  }

  return failures;
}

const TOGGLE_BUTTON_SELECTED_FILL = /^(--ki-(?:icon-)?button-([a-z]+))-selected-bg$/u;
const QUIET_TOGGLE_BUTTON_VARIANTS = new Set(['ghost', 'quaternary']);

function sweepToggleButtonFills(theme, scheme, declarations) {
  const failures = [];
  const resolveColor = (name) => parseColor(resolveCustomProperty(name, declarations));
  const pages = CONTROL_PAGE_SURFACES.map((surface) => [surface, resolveColor(surface)]);

  // Spec 094 S9 requires 3:1 between states in addition to the shape cue.
  // Paint each fill over the page first so a transparent state shows that page.
  for (const selected of declarations.keys()) {
    const match = TOGGLE_BUTTON_SELECTED_FILL.exec(selected);
    if (match === null) continue;

    const [, stem, variant] = match;
    const sharedFill = QUIET_TOGGLE_BUTTON_VARIANTS.has(variant)
      ? '--ki-button-toggle-quiet-bg'
      : '--ki-button-toggle-unselected-bg';
    const unselected = variant === 'outline' ? `${stem}-rest-bg` : sharedFill;
    const selectedFill = resolveColor(selected);
    const unselectedFill = resolveColor(unselected);

    for (const [surface, page] of pages) {
      const ratio = contrastRatio(
        compositeOver(selectedFill, page),
        compositeOver(unselectedFill, page),
      );
      if (ratio < NON_TEXT_MIN_RATIO) {
        failures.push(
          `${theme}/${scheme} ${selected} against ${unselected} over ${surface}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
        );
      }
    }
  }

  return failures;
}

function sweepSwitchGlyphs(theme, scheme, declarations) {
  const failures = [];
  const resolveColor = (name) => parseColor(resolveCustomProperty(name, declarations));
  const pages = CONTROL_PAGE_SURFACES.map(resolveColor);

  // WCAG 1.4.11 exempts inactive controls. A transparent glyph paints no mark.
  for (const state of ['checked', 'unchecked']) {
    const glyphName = `--ki-switch-glyph-${state}`;
    const glyph = resolveColor(glyphName);
    if (glyph.a === 0) continue;

    for (const interaction of ['rest', 'hover', 'active']) {
      const stem = `--ki-switch-${state}-${interaction}`;
      const thumbName = `${stem}-thumb`;
      const thumb = resolveColor(thumbName);
      const track = resolveColor(`${stem}-track`);
      const ratio = Math.min(
        ...pages.map((page) =>
          contrastRatio(glyph, compositeOver(thumb, compositeOver(track, page))),
        ),
      );
      if (ratio < NON_TEXT_MIN_RATIO) {
        failures.push(
          `${theme}/${scheme} ${glyphName} on ${thumbName}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
        );
      }
    }
  }
  return failures;
}

// The contexts every theme is swept in: the standard appearance, then each
// mode, identified by the declaration that switches it on (specs 043/044).
// Every sweep above runs in every context — a mode may strengthen the
// standard appearance, never weaken it — and each mode adds its own.
export const CONTEXTS = [
  { name: 'standard', activation: null },
  { name: 'reduced-transparency', activation: "[data-ki-transparency='reduce']" },
  { name: 'contrast-more', activation: "[data-ki-contrast='more']" },
];

const ENHANCED_TEXT_PAIRS = ['--ki-surface-s0', '--ki-surface-s1', '--ki-surface-s2'].flatMap(
  (surface) => [
    { text: '--ki-text-high-em', surface },
    { text: '--ki-text-supporting', surface },
  ],
);

// Spec 043 D1 — the more-contrast thresholds.
export const ENHANCED_TEXT_RATIO = 7;
export const ENHANCED_BOUNDARY_RATIO = 4.5;
export const SEPARATOR_RATIO = 3;
export const ENHANCED_FOCUS_RING_WIDTH_PX = 3;
// A colour is neutral when its channels stay this close together. Measured on
// the shipped themes: the neutral inks and surfaces of both reach at most 0.06
// (material3's neutrals carry a violet cast), the weakest tone tint over the
// page 0.09, the brand fills 0.3 and more.
const NEUTRAL_CHROMA = 0.075;
// Separators and container edges: the rule a divider paints and the edge a
// container draws. DERIVED from the token roles, never listed per component:
// a `-divider-color`, the divider's own `-color`, a container's
// `-border-color`, an alert tone's `-border`, the dialog's border shorthand.
// Controls are excluded: their boundaries are swept above at their own,
// stronger threshold. The edge must also be drawn: `-border-width` and
// `-divider-width` of the containers must be non-zero, except where a theme
// draws no divider at all (a list or a tab row without one has nothing to
// separate visually).
const SEPARATOR_ROLE =
  /^--ki-(?:divider-color|[a-z-]+-divider-color|(?:card|tooltip)-border-color|alert-[a-z]+-border|dialog-border)$/u;
const DRAWN_EDGE_WIDTHS = ['--ki-card-border-width', '--ki-alert-border-width'];

export function separatorTokens(declarations) {
  return [...declarations.keys()].filter((name) => SEPARATOR_ROLE.test(name));
}

const SEPARATOR_SURFACES = ['--ki-surface-s0', '--ki-surface-s1'];
// A state wash only exists while a pointer or a key acts on the control, and
// is translucent on purpose: a light tint over the page or the cell beneath it
// (spec 044 D1). Glass in a hover or active state is still glass: a state
// cell is a wash only while it stays a tint, never a panel.
const STATE_WASH = /-(?:hover|active|pressed|highlight|focus)-/u;
const WASH_MAX_ALPHA = 0.5;
const BUTTON_ACTIVE_BG = /^--ki-button-[a-z]+-[a-z]+-active-bg$/u;

export function chroma({ r, g, b }) {
  return (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
}

function isNeutral(color) {
  return chroma(color) <= NEUTRAL_CHROMA;
}

function lengthInPx(value) {
  const match = /^(-?[\d.]+)(px|rem)$/u.exec(value.trim());
  if (match === null) throw new Error(`Unsupported length ${value}`);
  return Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
}

// Spec 044 — every content cell is opaque, or paints nothing at all (a ghost
// cell at rest shows the page, which is not a translucent layer).
function sweepOpaqueSurfaces(theme, scheme, declarations) {
  const failures = [];
  for (const pair of componentPairs(declarations)) {
    const alpha = parseColor(resolveCustomProperty(pair.surface, declarations)).a;
    if (
      STATE_WASH.test(pair.surface) &&
      alpha <= WASH_MAX_ALPHA &&
      !BUTTON_ACTIVE_BG.test(pair.surface) &&
      !FAB_STATE_BG.test(pair.surface)
    ) {
      continue;
    }
    if (alpha > 0 && alpha < 1) {
      failures.push(
        `${theme}/${scheme} ${pair.surface}: alpha ${alpha} (a content surface must be opaque)`,
      );
    }
  }
  return failures;
}

// Spec 043 — the enhanced thresholds on top of the standard sweeps.
function sweepEnhancedContrast(theme, scheme, declarations) {
  const failures = [];
  const page = parseColor(resolveCustomProperty('--ki-surface-s0', declarations));
  const painted = (name, under = page) => {
    const raw = parseColor(resolveCustomProperty(name, declarations));
    return raw.a < 1 ? compositeOver(raw, under) : raw;
  };

  // The semantic pairs this mode strengthens: high-emphasis text and enabled
  // supporting text. The med-em emphasis step itself is not one of them: the
  // disabled ink draws from it and stays as it is.
  const textPairs = [
    ...ENHANCED_TEXT_PAIRS,
    ...MOBILE_NAV_TEXT_PAIRS,
    ...DIAGRAM_TEXT_PAIRS,
    ...componentPairs(declarations).filter((pair) => pair.minRatio === MIN_RATIO),
  ];
  for (const pair of textPairs) {
    const fill = painted(pair.surface);
    const wash = stateWash(pair.surface);
    const surface = wash === null ? fill : painted(wash, fill);
    const text = painted(pair.text, surface);
    if (!isNeutral(surface) || !isNeutral(text)) continue;
    const ratio = contrastRatio(text, surface);
    if (ratio < ENHANCED_TEXT_RATIO) {
      failures.push(
        `${theme}/${scheme} ${pair.text} on ${pair.surface}: ${formatRatio(ratio)} (min ${ENHANCED_TEXT_RATIO} for neutral text)`,
      );
    }
  }

  failures.push(...sweepPlaceholders(theme, scheme, declarations, ENHANCED_TEXT_RATIO));

  // A neutral boundary rises to 4.5:1. A boundary drawn in a brand or tone
  // colour — a checked box, an invalid field's danger edge, a focused field's
  // brand edge — keeps the standard 3:1, exactly as text on brand and tone
  // fills keeps 4.5:1 (spec 043 D2): raising it is a palette decision.
  for (const surfaceName of CONTROL_PAGE_SURFACES) {
    const surface = painted(surfaceName);
    for (const cell of controlBoundaryCells(declarations)) {
      let best = { ratio: 0, member: null, color: null };
      for (const member of cell.members) {
        const color = painted(member, surface);
        const ratio = contrastRatio(color, surface);
        if (ratio > best.ratio) best = { ratio, member, color };
      }
      if (best.color === null || !isNeutral(best.color)) continue;
      if (best.ratio < ENHANCED_BOUNDARY_RATIO) {
        failures.push(
          `${theme}/${scheme} ${cell.stem} on ${surfaceName}: ${formatRatio(best.ratio)} (min ${ENHANCED_BOUNDARY_RATIO} for a neutral boundary, strongest edge ${best.member})`,
        );
      }
    }
  }

  const separators = separatorTokens(declarations);
  if (!separators.includes('--ki-divider-color')) {
    failures.push(
      `${theme}/${scheme}: no separator tokens derived — the token naming convention drifted`,
    );
  }
  for (const width of DRAWN_EDGE_WIDTHS) {
    if (lengthInPx(resolveCustomProperty(width, declarations)) <= 0) {
      failures.push(`${theme}/${scheme} ${width}: the container edge is not drawn`);
    }
  }
  const edgeColour = (name) => {
    const value = resolveCustomProperty(name, declarations);
    if (value === 'none') return null;
    const colour = /(?:#[0-9a-f]{3,8}|rgba?\([^()]*\))\s*$/iu.exec(
      value.replaceAll(/var\((--[a-z0-9-]+)\)/gu, (_, reference) =>
        resolveCustomProperty(reference, declarations),
      ),
    );
    if (colour === null) throw new Error(`${name} has no edge colour: ${value}`);
    return parseColor(colour[0]);
  };
  for (const surfaceName of SEPARATOR_SURFACES) {
    const surface = painted(surfaceName);
    for (const separator of separators) {
      const colour = edgeColour(separator);
      if (colour === null) {
        failures.push(`${theme}/${scheme} ${separator}: none (a container edge must be drawn)`);
        continue;
      }
      const ratio = contrastRatio(colour.a < 1 ? compositeOver(colour, surface) : colour, surface);
      if (ratio < SEPARATOR_RATIO) {
        failures.push(
          `${theme}/${scheme} ${separator} on ${surfaceName}: ${formatRatio(ratio)} (min ${SEPARATOR_RATIO} for a separator)`,
        );
      }
    }
  }

  const ringWidth = lengthInPx(resolveCustomProperty('--ki-focus-ring-width', declarations));
  if (ringWidth < ENHANCED_FOCUS_RING_WIDTH_PX) {
    failures.push(
      `${theme}/${scheme} --ki-focus-ring-width: ${ringWidth}px (min ${ENHANCED_FOCUS_RING_WIDTH_PX}px)`,
    );
  }
  for (const surfaceName of SEPARATOR_SURFACES) {
    const surface = painted(surfaceName);
    const ratio = contrastRatio(painted('--ki-focus-ring-color', surface), surface);
    if (ratio < ENHANCED_BOUNDARY_RATIO) {
      failures.push(
        `${theme}/${scheme} --ki-focus-ring-color on ${surfaceName}: ${formatRatio(ratio)} (min ${ENHANCED_BOUNDARY_RATIO})`,
      );
    }
  }

  return failures;
}

function sweepChartMarks(theme, scheme, declarations) {
  const failures = [];
  const surface = resolveColour('--ki-chart-bg', declarations);
  const mark = (name) => resolveColour(`--ki-chart-${name}`, declarations);
  for (const name of [
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    'neutral',
    'div-below',
    'div-mid',
    'div-above',
  ]) {
    // Spec 180 documents the one printed/tabulated Material 3 light gold.
    if (name === '5' && scheme === 'light' && baseThemeName(theme) === 'material3') continue;
    const ratio = contrastRatio(mark(name), surface);
    if (ratio < NON_TEXT_MIN_RATIO)
      failures.push(
        `${theme}/${scheme} --ki-chart-${name} on --ki-chart-bg: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
      );
  }
  if (theme.endsWith('+contrast-more')) {
    for (const name of ['grid', 'axis']) {
      const ratio = contrastRatio(compositeOver(mark(name), surface), surface);
      if (ratio < SEPARATOR_RATIO)
        failures.push(
          `${theme}/${scheme} --ki-chart-${name} contrast: ${formatRatio(ratio)} (min ${SEPARATOR_RATIO})`,
        );
    }
  }
  let previous = 1;
  for (let step = 1; step <= 6; step += 1) {
    const ratio = contrastRatio(mark(`seq-${step}`), surface);
    if (ratio <= previous)
      failures.push(`${theme}/${scheme} chart sequential step ${step} does not increase contrast`);
    previous = ratio;
  }
  return failures;
}

function evaluateContext(theme, scheme, declarations) {
  const failures = [];
  const swept = componentPairs(declarations);
  failures.push(...sweepControlBoundaries(theme, scheme, declarations));
  failures.push(...sweepToggleButtonFills(theme, scheme, declarations));
  failures.push(...sweepSwitchGlyphs(theme, scheme, declarations));
  failures.push(...sweepRatioReadouts(theme, scheme, declarations));
  failures.push(...sweepOverlayRamps(theme, scheme, declarations));
  failures.push(...sweepPlaceholders(theme, scheme, declarations));
  failures.push(...sweepPageGraphics(theme, scheme, declarations));
  failures.push(...sweepChartMarks(theme, scheme, declarations));
  failures.push(...sweepToneInks(theme, scheme, declarations));
  failures.push(...sweepToneFamilies(theme, scheme, declarations));

  if (!swept.some((pair) => pair.component === CANARY_COMPONENT)) {
    failures.push(
      `${theme}/${scheme}: no ${CANARY_COMPONENT}-layer pairs matched — the component sweep pattern drifted from the token names`,
    );
  }

  // A translucent component cell composites over the page. Inline links
  // and rating glyphs can also sit directly on higher surface levels, including inside cards.
  // A component's -icon ink sits on its -bg at the non-text minimum.
  const quoteRule = '--ki-rich-text-editor-quote-divider-color';
  const marks = declarations.has(quoteRule)
    ? [
        {
          text: quoteRule,
          surface: '--ki-rich-text-editor-rest-bg',
          minRatio: NON_TEXT_MIN_RATIO,
        },
      ]
    : [];
  const icons = swept.flatMap(({ surface }) => {
    const ink = surface.replace(/-bg$/u, '-icon');
    return declarations.has(ink) ? [{ text: ink, surface, minRatio: NON_TEXT_MIN_RATIO }] : [];
  });
  for (const pair of [
    ...CONTRAST_PAIRS,
    ...MOBILE_NAV_TEXT_PAIRS,
    ...DIAGRAM_TEXT_PAIRS,
    ...MOBILE_NAV_STATE_PAIRS,
    ...DIAGRAM_MARK_PAIRS,
    ...swept,
    ...icons,
    ...marks,
  ]) {
    const text = parseColor(resolveCustomProperty(pair.text, declarations));
    const rawSurface = parseColor(resolveCustomProperty(pair.surface, declarations));
    const backdrops =
      (pair.component === 'link' || pair.component === 'rating') && rawSurface.a < 1
        ? CONTROL_PAGE_SURFACES
        : ['--ki-surface-s0'];
    const min = pair.minRatio ?? MIN_RATIO;

    for (const backdrop of backdrops) {
      const fill =
        rawSurface.a < 1
          ? compositeOver(rawSurface, parseColor(resolveCustomProperty(backdrop, declarations)))
          : rawSurface;
      const wash = stateWash(pair.surface);
      const surface = wash === null ? fill : compositeOver(resolveColour(wash, declarations), fill);
      const ratio = contrastRatio(text, surface);
      if (ratio < min) {
        const suffix = backdrops.length > 1 ? ` over ${backdrop}` : '';
        failures.push(
          `${theme}/${scheme} ${pair.text} on ${pair.surface}${suffix}: ${formatRatio(ratio)} (min ${min})`,
        );
      }
    }
  }

  return failures;
}

// A mode never touches a disabled control (spec 043 D1, spec 044 D1): every
// disabled cell resolves exactly as it does in the standard appearance. A
// disabled ink raised to enabled-like contrast reads as operable.
const DISABLED_CELL = /-disabled-/u;

function sweepDisabledUnchanged(theme, scheme, declarations, standard) {
  const failures = [];
  for (const name of declarations.keys()) {
    if (!name.startsWith('--ki-') || !DISABLED_CELL.test(name)) continue;
    const moded = resolveCustomProperty(name, declarations);
    const unchanged = resolveCustomProperty(name, standard);
    if (moded !== unchanged) {
      failures.push(
        `${theme}/${scheme} ${name}: ${moded} (a mode must leave disabled cells at ${unchanged})`,
      );
    }
  }
  return failures;
}

// Every component's focus ring follows the mode, whichever theme painted it:
// a theme override of one component's ring width would keep the standard 2px.
const FOCUS_RING_WIDTH = /^--ki-[a-z0-9-]+-focus-ring-width$/u;

function sweepFocusRingWidths(theme, scheme, declarations) {
  return [...declarations.keys()]
    .filter((name) => FOCUS_RING_WIDTH.test(name))
    .map((name) => [name, lengthInPx(resolveCustomProperty(name, declarations))])
    .filter(([, width]) => width < ENHANCED_FOCUS_RING_WIDTH_PX)
    .map(
      ([name, width]) =>
        `${theme}/${scheme} ${name}: ${width}px (min ${ENHANCED_FOCUS_RING_WIDTH_PX}px)`,
    );
}

function sweepScenePaint(theme, scheme, declarations, mode) {
  const role = (name) => {
    const property = `--ki-scene-${name}`;
    return resolveColour(
      name === 'on-ink' && declarations.get(property) === 'currentColor'
        ? '--ki-scene-surface'
        : property,
      declarations,
    );
  };
  if (!declarations.has('--ki-scene-surface')) return [];
  const page = resolveColour('--ki-surface-base', declarations);
  const scene = compositeOver(role('surface'), page);
  const pairs = [
    ...['ink', 'ink-muted', 'ink-subtle'].flatMap((ink) =>
      ['surface', 'node', 'node-muted', 'accent-soft'].map((fill) => [
        ink,
        fill,
        mode === 'contrast-more' && fill !== 'accent-soft' ? 7 : MIN_RATIO,
      ]),
    ),
    ['accent-text', 'surface', MIN_RATIO],
    ['accent-text', 'accent-soft', MIN_RATIO],
    ['on-accent', 'accent', MIN_RATIO],
    ...['positive', 'negative'].flatMap((tone) => [
      [`${tone}-text`, 'surface', MIN_RATIO],
      [`${tone}-text`, `${tone}-soft`, MIN_RATIO],
    ]),
    ...['mark', 'connector', 'accent', 'series-1', 'series-2', 'series-3', 'series-4'].map(
      (mark) => [mark, 'surface', NON_TEXT_MIN_RATIO],
    ),
    ...['series-1', 'series-2', 'series-3', 'series-4'].map((fill) => ['on-ink', fill, MIN_RATIO]),
  ];
  const failures = [];
  for (const [ink, fill, minimum] of pairs) {
    const back = fill === 'surface' ? scene : compositeOver(role(fill), scene);
    const front = compositeOver(role(ink), back);
    const contrast = contrastRatio(front, back);
    if (contrast < minimum)
      failures.push(
        `${theme}/${scheme} scene ${ink} on ${fill}: ${formatRatio(contrast)}:1 (min ${minimum}:1)`,
      );
  }
  return failures;
}

export function evaluateCss(theme, css) {
  const failures = [];
  const standard = collectSchemeDeclarations(css);

  for (const context of CONTEXTS) {
    const label = context.activation === null ? theme : `${theme}+${context.name}`;
    const schemes = collectSchemeDeclarations(css, context.activation);

    for (const [scheme, declarations] of Object.entries(schemes)) {
      failures.push(...evaluateContext(label, scheme, declarations));
      failures.push(...sweepScenePaint(label, scheme, declarations, context.name));
      if (context.activation !== null) {
        failures.push(...sweepOpaqueSurfaces(label, scheme, declarations));
        failures.push(...sweepDisabledUnchanged(label, scheme, declarations, standard[scheme]));
      }
      if (context.name === 'contrast-more') {
        failures.push(...sweepEnhancedContrast(label, scheme, declarations));
        failures.push(...sweepFocusRingWidths(label, scheme, declarations));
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
