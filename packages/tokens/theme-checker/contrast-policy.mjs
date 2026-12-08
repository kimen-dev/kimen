import { compositeOver, contrastRatio, parseColor, relativeLuminance } from './contrast-colors.mjs';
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
} from './contrast-roles.mjs';

// Keep near-threshold failures legible and leave comparisons at full precision.
const formatRatio = (ratio) => Number(ratio.toFixed(4));

export function resolveContrastPairs() {
  return CONTRAST_PAIRS;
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

/** The token whose own value a reference chain ends at, such as a ramp step. */
function tokenOrigin(name, declarations) {
  const seen = new Set();
  let current = name;
  while (!seen.has(current)) {
    seen.add(current);
    const reference = declarations.get(current)?.match(/^var\((--ki-[\w-]+)\)$/u);
    if (!reference) return current;
    current = reference[1];
  }
  return current;
}

const hexChannel = (channel) => Math.round(channel).toString(16).padStart(2, '0');
const hexColor = ({ r, g, b }) => `#${hexChannel(r)}${hexChannel(g)}${hexChannel(b)}`;

/**
 * The opaque colour nearest to `ink` that reaches `min` against `surface`,
 * moving toward black or white, whichever can reach it.
 */
function nearestPassing(ink, surface, min) {
  const extremes = [
    { direction: 'darken', color: { r: 0, g: 0, b: 0, a: 1 } },
    { direction: 'lighten', color: { r: 255, g: 255, b: 255, a: 1 } },
  ].filter(({ color }) => contrastRatio(color, surface) >= min);
  const mix = (target, amount) => ({
    r: Math.round(ink.r + (target.r - ink.r) * amount),
    g: Math.round(ink.g + (target.g - ink.g) * amount),
    b: Math.round(ink.b + (target.b - ink.b) * amount),
    a: 1,
  });
  const options = extremes.map(({ direction, color }) => {
    let low = 0;
    let high = 1;
    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2;
      if (contrastRatio(mix(color, middle), surface) >= min) high = middle;
      else low = middle;
    }
    return { direction, amount: high, color: mix(color, high) };
  });
  return options.sort((a, b) => a.amount - b.amount)[0];
}

/**
 * A contrast failure with the values, their source tokens and a remedy.
 * `sourceOf` names the authored token a public token reads, when the caller
 * knows the theme's aliases; the stylesheet's own references are the fallback.
 */
function explainPair(failure, { pair, text, surface, min }, declarations, sourceOf) {
  const ink = text.a < 1 ? compositeOver(text, surface) : text;
  const trace = (name) => sourceOf?.(name) ?? tokenOrigin(name, declarations);
  const origin = trace(pair.text);
  const background = trace(pair.surface);
  const source = (name, from) => (from === name ? '' : ` from ${from}`);
  const facts = [
    `${pair.text} is ${hexColor(ink)}${source(pair.text, origin)}`,
    `the background paints ${hexColor(surface)}${source(pair.surface, background)}`,
  ];
  const fix = text.a < 1 ? undefined : nearestPassing(text, surface, min);
  const remedy = fix
    ? `${fix.direction === 'darken' ? 'Darken' : 'Lighten'} ${origin} to ${hexColor(fix.color)} or change the background.`
    : `Change ${origin} or the background.`;
  return `${failure}. ${facts.join('; ')}. ${remedy}`;
}

const PAGE_BASE = '--ki-surface-base';
const PAGE = '--ki-surface-s0';

function pageColor(declarations, surface = PAGE) {
  const fill = resolveColour(surface, declarations);
  if (fill.a === 1 || !declarations.has(PAGE_BASE)) return fill;
  const under = surface === PAGE ? resolveColour(PAGE_BASE, declarations) : pageColor(declarations);
  return compositeOver(fill, under);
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

function sweepPlaceholders(profile, declarations, minRatio = MIN_RATIO) {
  const failures = [];
  const page = pageColor(declarations);
  const cells = placeholderCells(declarations);

  // The canary: ki-input is always present and always has a placeholder, so a
  // zero-length derivation means the naming convention drifted.
  if (cells.length === 0) {
    failures.push(`${profile}: no placeholder cells derived — the token naming convention drifted`);
  }

  for (const cell of cells) {
    if (cell.fills.length === 0) {
      failures.push(
        `${profile} ${cell.placeholder}: a placeholder with no field fill to be read against`,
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
          `${profile} ${cell.placeholder} on ${fillName}: ${formatRatio(ratio)} (min ${minRatio})`,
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
const BUTTON_PAGE_SURFACES = [...CONTROL_PAGE_SURFACES, '--ki-surface-s3', '--ki-surface-s4'];
const BUTTON_SURFACE = /^--ki-(?:(?:icon-)?button-|fab-)/u;
const BUTTON_REST_BG =
  /(?:-rest-bg$|^--ki-fab(?:-menu-trigger|-menu-item)?(?:-primary|-surface)?-bg$)/u;
const BUTTON_OUTLINE_BG = /^--ki-(?:icon-)?button-outline-(?:rest|hover)-bg$/u;
const BUTTON_OUTLINE_REST_BG = /^--ki-(?:icon-)?button-outline-rest-bg$/u;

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
function sweepRatioReadouts(profile, declarations) {
  const failures = [];
  const page = pageColor(declarations);
  const pairs = ratioReadoutPairs(declarations);

  // The canary: ki-progress is the only bar-shaped readout in the inventory and
  // is always present, so a zero-length derivation means the naming convention
  // drifted, not that the library stopped having one.
  if (pairs.length === 0) {
    failures.push(
      `${profile}: no indicator/track readout pairs derived — the token naming convention drifted`,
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
        `${profile} ${pair.indicator} on ${pair.track}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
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

function sweepPageGraphics(profile, declarations) {
  const failures = [];
  const page = pageColor(declarations);
  const painted = (name) => {
    const raw = parseColor(resolveCustomProperty(name, declarations));
    return raw.a < 1 ? compositeOver(raw, page) : raw;
  };
  const marks = pageGraphicMarks(declarations);

  // The canary: ki-status is always present, so a zero-length derivation means
  // the naming convention drifted, not that the library stopped having marks.
  if (marks.length === 0) {
    failures.push(
      `${profile}: no page-graphic marks derived — the token naming convention drifted`,
    );
  }

  for (const mark of marks) {
    const ratio = contrastRatio(painted(mark), page);

    if (ratio < NON_TEXT_MIN_RATIO) {
      failures.push(
        `${profile} ${mark} on --ki-surface-s0: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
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
        `${profile} ${pair.current} against ${pair.resting}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO}; colour is all that marks the current one)`,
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

function sweepToneInks(profile, declarations) {
  const failures = [];
  const page = pageColor(declarations);
  const inks = toneInks(declarations);

  // The canary: the danger ink is always present, so a zero-length derivation
  // means the naming convention drifted.
  if (inks.length === 0) {
    failures.push(`${profile}: no tone inks derived — the token naming convention drifted`);
  }

  for (const ink of inks) {
    const ratio = contrastRatio(parseColor(resolveCustomProperty(ink, declarations)), page);

    if (ratio < MIN_RATIO) {
      failures.push(
        `${profile} ${ink} on --ki-surface-s0: ${formatRatio(ratio)} (min ${MIN_RATIO})`,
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
  const page = pageColor(declarations);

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

const DARK_PRIMARY_STEMS = ['rest', 'hover', 'active'].map(
  (state) => `--ki-button-primary-*-${state}-bg`,
);

function sweepToneFamilies(profile, declarations, scheme, darkInversePrimary) {
  const failures = [];
  const allowedSplits = new Set(
    scheme === 'dark' && darkInversePrimary !== 'forbidden' ? DARK_PRIMARY_STEMS : [],
  );
  // The canary: ki-badge always comes in tones, so a zero-length derivation
  // means the naming convention drifted.
  if (toneFamilies(declarations).length === 0) {
    failures.push(`${profile}: no tone families derived — the token naming convention drifted`);
  }

  for (const { stem, lightFill, darkFill } of splitToneFamilies(declarations)) {
    // Onmars pairs an inverse neutral with two dark chromatic tones. An app
    // may inherit that exact polarity or use one polarity across all tones.
    if (
      allowedSplits.has(stem) &&
      lightFill.length === 1 &&
      lightFill.includes('neutral') &&
      darkFill.length === 2 &&
      darkFill.includes('success') &&
      darkFill.includes('danger')
    ) {
      allowedSplits.delete(stem);
      continue;
    }
    failures.push(
      `${profile} ${stem}: ${lightFill.join(', ')} paint dark ink on a light fill where ${darkFill.join(', ')} paint light ink on a dark one — a tone resolved in the other colour scheme`,
    );
  }
  if (darkInversePrimary === 'required') {
    for (const stem of allowedSplits) {
      failures.push(
        `${profile} ${stem}: the onmars primary neutral must have a light fill while success and danger have dark fills`,
      );
    }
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

function sweepOverlayRamps(profile, declarations, skipOverlayRamp) {
  const failures = [];
  const page = pageColor(declarations);
  const ramps = overlayRamps(declarations);

  if (ramps.length === 0) {
    failures.push(
      `${profile}: no hover/active overlay pairs derived — the token naming convention drifted`,
    );
  }

  for (const ramp of ramps) {
    const hover = parseColor(resolveCustomProperty(ramp.hover, declarations));
    const active = parseColor(resolveCustomProperty(ramp.active, declarations));

    if (ramp.fills.length === 0) {
      failures.push(`${profile} ${ramp.stem}: an overlay pair with no rest fill to wash`);
      continue;
    }

    if (skipOverlayRamp?.(ramp)) continue;

    for (const fillName of ramp.fills) {
      const rawFill = parseColor(resolveCustomProperty(fillName, declarations));
      const fill = rawFill.a < 1 ? compositeOver(rawFill, page) : rawFill;
      const rest = relativeLuminance(fill);
      const hovered = relativeLuminance(compositeOver(hover, fill)) - rest;
      const pressed = relativeLuminance(compositeOver(active, fill)) - rest;

      if (hovered !== 0 && Math.sign(pressed) !== Math.sign(hovered)) {
        failures.push(
          `${profile} ${ramp.active} over ${fillName}: washes ${pressed > 0 ? 'lighter' : 'darker'} where ${ramp.hover} washes ${hovered > 0 ? 'lighter' : 'darker'} — pressed reverses hover`,
        );
        continue;
      }
      if (Math.abs(pressed) <= Math.abs(hovered)) {
        failures.push(
          `${profile} ${ramp.active} over ${fillName}: moves the fill by ${Math.abs(pressed).toFixed(4)} where ${ramp.hover} moves it by ${Math.abs(hovered).toFixed(4)} — pressed is not a step beyond hover`,
        );
      }
    }
  }

  return failures;
}

function sweepControlBoundaries(profile, declarations, minRatio = NON_TEXT_MIN_RATIO) {
  const failures = [];

  for (const surfaceName of CONTROL_PAGE_SURFACES) {
    const page = pageColor(declarations, surfaceName);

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
          `${profile} ${cell.stem} on ${surfaceName}: ${formatRatio(best)} (min ${minRatio}, strongest edge ${via})`,
        );
      }
    }
  }

  return failures;
}

const TOGGLE_BUTTON_SELECTED_FILL = /^(--ki-(?:icon-)?button-([a-z]+))-selected-bg$/u;
const QUIET_TOGGLE_BUTTON_VARIANTS = new Set(['ghost', 'quaternary']);

function sweepToggleButtonFills(profile, declarations) {
  const failures = [];
  const resolveColor = (name) => parseColor(resolveCustomProperty(name, declarations));
  const pages = CONTROL_PAGE_SURFACES.map((surface) => [surface, pageColor(declarations, surface)]);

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
          `${profile} ${selected} against ${unselected} over ${surface}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
        );
      }
    }
  }

  return failures;
}

function sweepSwitchGlyphs(profile, declarations) {
  const failures = [];
  const resolveColor = (name) => parseColor(resolveCustomProperty(name, declarations));
  const pages = CONTROL_PAGE_SURFACES.map((surface) => pageColor(declarations, surface));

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
          `${profile} ${glyphName} on ${thumbName}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
        );
      }
    }
  }
  return failures;
}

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

// Unselected toggles reuse these three palettes. Their hover wash is applied
// above the same fill; pressing removes it and selected toggles keep their fill.
const BUTTON_TOGGLE_HOVER_PAIRS = ['button', 'icon-button'].flatMap((kind) =>
  [
    { surface: '--ki-button-toggle-unselected-bg', text: '--ki-button-toggle-unselected-fg' },
    { surface: '--ki-button-toggle-quiet-bg', text: '--ki-button-toggle-quiet-fg' },
    { surface: '--ki-button-toggle-quiet-bg', text: '--ki-button-quaternary-neutral-hover-fg' },
  ].map((pair) => ({
    ...pair,
    wash: `--ki-${kind}-toggle-unselected-hover-overlay`,
    minRatio: kind === 'button' ? MIN_RATIO : NON_TEXT_MIN_RATIO,
  })),
);

function pressedOutlinePairs(pairs) {
  return pairs
    .filter(({ surface }) => BUTTON_OUTLINE_REST_BG.test(surface))
    .map((pair) => ({ ...pair, pressed: true }));
}

function pairBackdrops(pair, fill) {
  if (fill.a < 1) {
    if (BUTTON_SURFACE.test(pair.surface)) {
      return !pair.pressed && BUTTON_REST_BG.test(pair.surface)
        ? CONTROL_PAGE_SURFACES
        : BUTTON_PAGE_SURFACES;
    }
    if (pair.component === 'link' || pair.component === 'rating') return CONTROL_PAGE_SURFACES;
  }
  return ['--ki-surface-s0'];
}

function* paintedTextPairs(pairs, declarations) {
  for (const pair of pairs) {
    const text = resolveColour(pair.text, declarations);
    const fill = resolveColour(pair.surface, declarations);
    const washName = pair.wash ?? stateWash(pair.surface);
    const wash = washName === null ? null : resolveColour(washName, declarations);
    const backdrops = pairBackdrops(pair, fill);
    for (const backdrop of backdrops) {
      const base =
        pair.surface === PAGE
          ? pageColor(declarations)
          : fill.a < 1
            ? compositeOver(fill, pageColor(declarations, backdrop))
            : fill;
      const surface = wash === null ? base : compositeOver(wash, base);
      const washLabel = pair.wash === undefined ? '' : ` with ${pair.wash}`;
      const state = pair.pressed ? ' while pressed' : '';
      const suffix = backdrops.length > 1 ? ` over ${backdrop}` : '';
      yield {
        pair,
        text,
        surface,
        label: `${pair.text} on ${pair.surface}${washLabel}${state}${suffix}`,
      };
    }
  }
}

function sweepButtonEdges(profile, declarations, pairs) {
  const outlines = pairs.filter((pair) => BUTTON_OUTLINE_BG.test(pair.surface));
  const failures = [];
  for (const backdrop of BUTTON_PAGE_SURFACES) {
    const page = pageColor(declarations, backdrop);
    // Both rings have an outward offset, so the pixels beneath them are page
    // pixels. Focus otherwise keeps the current rest, hover or pressed paint.
    for (const ring of ['--ki-button-focus-ring-color', '--ki-focus-ring-color']) {
      const ratio = contrastRatio(resolveColour(ring, declarations), page);
      if (ratio < NON_TEXT_MIN_RATIO) {
        failures.push(
          `${profile} ${ring} over ${backdrop}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
        );
      }
    }
    // Outline makes the border part of the control's visible shape. Other
    // button hairlines and bevels are decorative; the text or glyph carries
    // the action. Pressed outlines reuse the entire resting paint, so this
    // edge check covers both states. The pressed label still covers s0–s4.
    for (const { surface } of outlines) {
      if (BUTTON_REST_BG.test(surface) && !CONTROL_PAGE_SURFACES.includes(backdrop)) {
        continue;
      }
      const border = surface.replace(/-bg$/u, '-border');
      const fill = compositeOver(resolveColour(surface, declarations), page);
      const edge = compositeOver(resolveColour(border, declarations), fill);
      const ratio = Math.min(contrastRatio(edge, page), contrastRatio(edge, fill));
      if (ratio < NON_TEXT_MIN_RATIO) {
        failures.push(
          `${profile} ${border} on ${surface} over ${backdrop}: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
        );
      }
    }
  }
  return failures;
}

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
function sweepOpaqueSurfaces(profile, declarations) {
  const failures = [];
  for (const pair of componentPairs(declarations)) {
    const alpha = resolveColour(pair.surface, declarations).a;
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
        `${profile} ${pair.surface}: alpha ${alpha} (a content surface must be opaque)`,
      );
    }
  }
  return failures;
}

// Spec 043 — the enhanced thresholds on top of the standard sweeps.
function sweepEnhancedContrast(profile, declarations) {
  const failures = [];
  const page = pageColor(declarations);
  const painted = (name, under = page) => {
    const raw = parseColor(resolveCustomProperty(name, declarations));
    return raw.a < 1 ? compositeOver(raw, under) : raw;
  };

  // The semantic pairs this mode strengthens: high-emphasis text and enabled
  // supporting text. The med-em emphasis step itself is not one of them: the
  // disabled ink draws from it and stays as it is.
  const pairs = componentPairs(declarations);
  const textPairs = [
    ...ENHANCED_TEXT_PAIRS,
    ...MOBILE_NAV_TEXT_PAIRS,
    ...DIAGRAM_TEXT_PAIRS,
    ...[...pairs, ...pressedOutlinePairs(pairs)].filter((pair) => pair.minRatio === MIN_RATIO),
    ...BUTTON_TOGGLE_HOVER_PAIRS.filter((pair) => pair.minRatio === MIN_RATIO),
  ];
  for (const { text, surface, label } of paintedTextPairs(textPairs, declarations)) {
    if (!isNeutral(surface) || !isNeutral(compositeOver(text, surface))) continue;
    const ratio = contrastRatio(text, surface);
    if (ratio < ENHANCED_TEXT_RATIO) {
      failures.push(
        `${profile} ${label}: ${formatRatio(ratio)} (min ${ENHANCED_TEXT_RATIO} for neutral text)`,
      );
    }
  }

  failures.push(...sweepPlaceholders(profile, declarations, ENHANCED_TEXT_RATIO));

  // A neutral boundary rises to 4.5:1. A boundary drawn in a brand or tone
  // colour — a checked box, an invalid field's danger edge, a focused field's
  // brand edge — keeps the standard 3:1, exactly as text on brand and tone
  // fills keeps 4.5:1 (spec 043 D2): raising it is a palette decision.
  for (const surfaceName of CONTROL_PAGE_SURFACES) {
    const surface = pageColor(declarations, surfaceName);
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
          `${profile} ${cell.stem} on ${surfaceName}: ${formatRatio(best.ratio)} (min ${ENHANCED_BOUNDARY_RATIO} for a neutral boundary, strongest edge ${best.member})`,
        );
      }
    }
  }

  const separators = separatorTokens(declarations);
  if (!separators.includes('--ki-divider-color')) {
    failures.push(`${profile}: no separator tokens derived — the token naming convention drifted`);
  }
  for (const width of DRAWN_EDGE_WIDTHS) {
    if (lengthInPx(resolveCustomProperty(width, declarations)) <= 0) {
      failures.push(`${profile} ${width}: the container edge is not drawn`);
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
    const surface = pageColor(declarations, surfaceName);
    for (const separator of separators) {
      const colour = edgeColour(separator);
      if (colour === null) {
        failures.push(`${profile} ${separator}: none (a container edge must be drawn)`);
        continue;
      }
      const ratio = contrastRatio(colour.a < 1 ? compositeOver(colour, surface) : colour, surface);
      if (ratio < SEPARATOR_RATIO) {
        failures.push(
          `${profile} ${separator} on ${surfaceName}: ${formatRatio(ratio)} (min ${SEPARATOR_RATIO} for a separator)`,
        );
      }
    }
  }

  const ringWidth = lengthInPx(resolveCustomProperty('--ki-focus-ring-width', declarations));
  if (ringWidth < ENHANCED_FOCUS_RING_WIDTH_PX) {
    failures.push(
      `${profile} --ki-focus-ring-width: ${ringWidth}px (min ${ENHANCED_FOCUS_RING_WIDTH_PX}px)`,
    );
  }
  for (const surfaceName of SEPARATOR_SURFACES) {
    const surface = pageColor(declarations, surfaceName);
    const ratio = contrastRatio(painted('--ki-focus-ring-color', surface), surface);
    if (ratio < ENHANCED_BOUNDARY_RATIO) {
      failures.push(
        `${profile} --ki-focus-ring-color on ${surfaceName}: ${formatRatio(ratio)} (min ${ENHANCED_BOUNDARY_RATIO})`,
      );
    }
  }

  return failures;
}

function sweepChartMarks(profile, declarations, mode, skipChartMark) {
  const failures = [];
  const surface = compositeOver(
    resolveColour('--ki-chart-bg', declarations),
    pageColor(declarations),
  );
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
    if (skipChartMark?.(name)) continue;
    const ratio = contrastRatio(mark(name), surface);
    if (ratio < NON_TEXT_MIN_RATIO)
      failures.push(
        `${profile} --ki-chart-${name} on --ki-chart-bg: ${formatRatio(ratio)} (min ${NON_TEXT_MIN_RATIO})`,
      );
  }
  if (mode === 'contrast-more') {
    for (const name of ['grid', 'axis']) {
      const ratio = contrastRatio(compositeOver(mark(name), surface), surface);
      if (ratio < SEPARATOR_RATIO)
        failures.push(
          `${profile} --ki-chart-${name} contrast: ${formatRatio(ratio)} (min ${SEPARATOR_RATIO})`,
        );
    }
  }
  let previous = 1;
  for (let step = 1; step <= 6; step += 1) {
    const ratio = contrastRatio(mark(`seq-${step}`), surface);
    if (ratio <= previous)
      failures.push(`${profile} chart sequential step ${step} does not increase contrast`);
    previous = ratio;
  }
  return failures;
}

function evaluateContext(profile, declarations, scheme, mode, exceptions, explain, origin) {
  const failures = [];
  const swept = componentPairs(declarations);
  failures.push(...sweepButtonEdges(profile, declarations, swept));
  failures.push(...sweepControlBoundaries(profile, declarations));
  failures.push(...sweepToggleButtonFills(profile, declarations));
  failures.push(...sweepSwitchGlyphs(profile, declarations));
  failures.push(...sweepRatioReadouts(profile, declarations));
  failures.push(...sweepOverlayRamps(profile, declarations, exceptions.skipOverlayRamp));
  failures.push(...sweepPlaceholders(profile, declarations));
  failures.push(...sweepPageGraphics(profile, declarations));
  failures.push(...sweepChartMarks(profile, declarations, mode, exceptions.skipChartMark));
  failures.push(...sweepToneInks(profile, declarations));
  failures.push(...sweepToneFamilies(profile, declarations, scheme, exceptions.darkInversePrimary));

  if (!swept.some((pair) => pair.component === CANARY_COMPONENT)) {
    failures.push(
      `${profile}: no ${CANARY_COMPONENT}-layer pairs matched — the component sweep pattern drifted from the token names`,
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
  const pairs = [
    ...CONTRAST_PAIRS,
    ...MOBILE_NAV_TEXT_PAIRS,
    ...DIAGRAM_TEXT_PAIRS,
    ...MOBILE_NAV_STATE_PAIRS,
    ...DIAGRAM_MARK_PAIRS,
    ...swept,
    ...pressedOutlinePairs(swept),
    ...BUTTON_TOGGLE_HOVER_PAIRS,
    ...icons,
    ...marks,
  ];
  for (const { pair, text, surface, label } of paintedTextPairs(pairs, declarations)) {
    const min = pair.minRatio ?? MIN_RATIO;
    const ratio = contrastRatio(text, surface);
    if (ratio < min) {
      const failure = `${profile} ${label}: ${formatRatio(ratio)} (min ${min})`;
      failures.push(
        explain
          ? explainPair(failure, { pair, text, surface, min }, declarations, origin)
          : failure,
      );
    }
  }

  return failures;
}

// A mode never touches a disabled control (spec 043 D1, spec 044 D1): every
// disabled cell resolves exactly as it does in the standard appearance. A
// disabled ink raised to enabled-like contrast reads as operable.
const DISABLED_CELL = /-disabled-/u;

function sweepDisabledUnchanged(profile, declarations, standard) {
  const failures = [];
  for (const name of declarations.keys()) {
    if (!name.startsWith('--ki-') || !DISABLED_CELL.test(name)) continue;
    const moded = resolveCustomProperty(name, declarations);
    const unchanged = resolveCustomProperty(name, standard);
    if (moded !== unchanged) {
      failures.push(
        `${profile} ${name}: ${moded} (a mode must leave disabled cells at ${unchanged})`,
      );
    }
  }
  return failures;
}

// Every component's focus ring follows the mode, whichever theme painted it:
// a theme override of one component's ring width would keep the standard 2px.
const FOCUS_RING_WIDTH = /^--ki-[a-z0-9-]+-focus-ring-width$/u;

function sweepFocusRingWidths(profile, declarations) {
  return [...declarations.keys()]
    .filter((name) => FOCUS_RING_WIDTH.test(name))
    .map((name) => [name, lengthInPx(resolveCustomProperty(name, declarations))])
    .filter(([, width]) => width < ENHANCED_FOCUS_RING_WIDTH_PX)
    .map(
      ([name, width]) => `${profile} ${name}: ${width}px (min ${ENHANCED_FOCUS_RING_WIDTH_PX}px)`,
    );
}

function sweepScenePaint(profile, declarations, mode) {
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
        mode === 'contrast-more' && fill !== 'accent-soft' ? ENHANCED_TEXT_RATIO : MIN_RATIO,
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
        `${profile} scene ${ink} on ${fill}: ${formatRatio(contrast)}:1 (min ${minimum}:1)`,
      );
  }
  return failures;
}

/** Evaluate the common accessibility policy over one resolved scheme and preference. */
export function evaluateContrastProfile({
  profile,
  declarations,
  standard,
  scheme,
  mode,
  exceptions = {},
  explain = false,
  origin,
}) {
  const failures = evaluateContext(
    profile,
    declarations,
    scheme,
    mode,
    exceptions,
    explain,
    origin,
  );
  failures.push(...sweepScenePaint(profile, declarations, mode));
  if (mode !== 'standard') {
    failures.push(...sweepOpaqueSurfaces(profile, declarations));
    failures.push(...sweepDisabledUnchanged(profile, declarations, standard));
  }
  if (mode === 'contrast-more') {
    failures.push(...sweepEnhancedContrast(profile, declarations));
    failures.push(...sweepFocusRingWidths(profile, declarations));
  }
  return failures;
}
