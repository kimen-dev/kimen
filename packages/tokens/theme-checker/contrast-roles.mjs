export const MIN_RATIO = 4.5;
// WCAG 1.4.11: a non-text UI graphic needs only 3:1, not the 4.5:1 text bar.
export const NON_TEXT_MIN_RATIO = 3;
// Components whose `-fg`/`-bg` cells paint a non-text control indicator (a
// radio's ring and selected dot), NOT label text — the label uses semantic
// --ki-text-* tokens, checked separately via CONTRAST_PAIRS. Holding these to
// 4.5:1 is wrong; the original per-component checker set radio's dot cells to
// 3:1 for exactly this reason (Codex review of 007).
//
// checkbox joins for the same reason, and it was always misclassified: its
// `-fg` is consumed by exactly one rule — `[part="control"] { color }` — which
// the `.mark` SVG inherits (`fill: none`, stroked path). It is a graphical
// object under WCAG 1.4.11, never text under 1.4.3. It passed at 4.5:1 only
// because the fill happened to be dark enough, and that accident is what hid
// the checked fill sitting at 2.35:1 against a dark page.
const NON_TEXT_COMPONENTS = new Set(['checkbox', 'radio']);
// Rating has both graphic and text pairs. Only the glyphs use WCAG 1.4.11.
const NON_TEXT_RATING_INKS = new Set([
  '--ki-rating-on-fg',
  '--ki-rating-primary-on-fg',
  '--ki-rating-off-fg',
]);
export const CONTRAST_PAIRS = [
  { text: '--ki-text-high-em', surface: '--ki-surface-s0' },
  { text: '--ki-text-med-em', surface: '--ki-surface-s0' },
  { text: '--ki-text-high-em', surface: '--ki-surface-s1' },
  // Help and error lines under a form control (spec 042 FR-011) sit on the
  // raised surface too, not only on the page; the tone-ink sweep below reads
  // the danger ink against s0 alone.
  { text: '--ki-text-med-em', surface: '--ki-surface-s1' },
  { text: '--ki-text-danger-high-em', surface: '--ki-surface-s1' },
  // The deprecated `--ki-text-danger` reads as "the error colour": whoever
  // still uses it sets text in it, so it must read as text.
  { text: '--ki-text-danger', surface: '--ki-surface-s0' },
  { text: '--ki-text-danger', surface: '--ki-surface-s1' },
  { text: '--ki-text-primary-on-primary', surface: '--ki-surface-primary-med-em' },
  // Secondary text on the success fill (the success button's own fill) read
  // 4.27:1 at white 72% and 1.43:1 on the light Material 3 dark fill
  // (design-system review 2026-11-20).
  { text: '--ki-text-secondary-on-success', surface: '--ki-surface-success-high-em' },
  // The neutral low-em ink sets supporting text and meta. Material 3 light
  // read 4.0-4.3:1 with the M3 outline tone (design-system review 2026-11-20).
  ...['--ki-surface-s0', '--ki-surface-s1', '--ki-surface-s2'].map((surface) => ({
    text: '--ki-text-low-em',
    surface,
  })),
  // The tonal med-em and low-em inks are published text tokens. Straight
  // from the ramp steps they read 1.3-3.5:1 on the light pages, with no
  // component painting them to trip a sweep (design-system review
  // 2026-11-20); every theme now sets them as readable inks on s0-s2.
  ...['primary', 'info', 'success', 'warning', 'danger'].flatMap((tone) =>
    ['med-em', 'low-em'].flatMap((emphasis) =>
      ['--ki-surface-s0', '--ki-surface-s1', '--ki-surface-s2'].map((surface) => ({
        text: `--ki-text-${tone}-${emphasis}`,
        surface,
      })),
    ),
  ),
];

// Both variants share the destination inks. Check each ink against both
// surfaces since the item and its painted background have distinct stems.
const MOBILE_NAV_SURFACES = ['--ki-mobile-nav-bg', '--ki-mobile-nav-floating-bg'];
export const MOBILE_NAV_TEXT_PAIRS = MOBILE_NAV_SURFACES.flatMap((surface) =>
  ['--ki-mobile-nav-item-fg', '--ki-mobile-nav-item-current-fg'].map((text) => ({ text, surface })),
);
export const MOBILE_NAV_STATE_PAIRS = MOBILE_NAV_SURFACES.map((surface) => ({
  text: '--ki-mobile-nav-indicator-fg',
  surface,
  minRatio: NON_TEXT_MIN_RATIO,
}));

// SVG paint and description tokens have distinct stems, so the component
// background/foreground naming sweep cannot infer their actual neighbours.
export const DIAGRAM_TEXT_PAIRS = [
  { text: '--ki-diagram-description-color', surface: '--ki-diagram-bg' },
  { text: '--ki-diagram-edge-color', surface: '--ki-diagram-bg' },
  { text: '--ki-diagram-node-fg', surface: '--ki-diagram-decision-bg' },
];
export const DIAGRAM_MARK_PAIRS = [
  ...['bg', 'node-bg', 'decision-bg'].map((fill) => ({
    text: '--ki-diagram-node-border',
    surface: `--ki-diagram-${fill}`,
  })),
  ...['bg', 'start-bg'].map((fill) => ({
    text: '--ki-diagram-start-border',
    surface: `--ki-diagram-${fill}`,
  })),
  { text: '--ki-diagram-edge-color', surface: '--ki-diagram-bg' },
].map((pair) => ({ ...pair, minRatio: NON_TEXT_MIN_RATIO }));

const SEMANTIC_LAYERS = new Set([
  'color',
  'surface',
  'text',
  'outline',
  'elevation',
  'shadow',
  'space',
  'typography',
  'radius',
  'motion',
  'duration',
  'ease',
  'opacity',
  'size',
  'border',
  'z',
]);
// The state/variant segment is OPTIONAL so a bare `--ki-<component>-bg` (e.g.
// ki-card's single surface pair) is swept too — a required middle segment
// silently dropped every component that names its base pair without a state
// (Codex review of 009).
export const FAB_STATE_BG =
  /^(--ki-fab(?:-menu-trigger|-menu-item)?(?:-primary|-surface)?)-(?:hover|active)-bg$/u;
const COMPONENT_BG_PATTERN = /^--ki-([a-z][a-z0-9]*)(?:-[\w-]+)?-bg$/u;
// Several foreground roles share the same painted surfaces.
const CODE_INKS = [
  '--ki-code-keyword',
  '--ki-code-string',
  '--ki-code-number',
  '--ki-code-function',
  '--ki-code-comment',
  '--ki-code-line-number',
];

const SHARED_SURFACE_FOREGROUNDS = {
  '--ki-code-bg': ['--ki-code-header-fg', ...CODE_INKS],
  '--ki-code-highlight-bg': ['--ki-code-fg', ...CODE_INKS],
  '--ki-rating-on-bg': ['--ki-rating-primary-on-fg'],
  '--ki-stat-bg': [
    '--ki-stat-label-fg',
    '--ki-stat-value-fg',
    '--ki-stat-delta-neutral-fg',
    '--ki-stat-delta-success-fg',
    '--ki-stat-delta-danger-fg',
  ],
  '--ki-tooltip-rich-bg': ['--ki-tooltip-rich-heading-fg'],
};

export function componentPairs(declarations) {
  const pairs = [];

  for (const name of declarations.keys()) {
    const match = name.match(COMPONENT_BG_PATTERN);
    if (!match || SEMANTIC_LAYERS.has(match[1]) || /-disabled-/u.test(name)) {
      continue;
    }
    const fab = name.match(FAB_STATE_BG);
    const foregrounds = [
      fab ? `${fab[1]}-fg` : name.replace(/-bg$/u, '-fg'),
      ...(SHARED_SURFACE_FOREGROUNDS[name] ?? []),
    ];
    for (const text of foregrounds) {
      if (declarations.has(text)) {
        pairs.push({
          component: match[1],
          text,
          surface: name,
          minRatio:
            NON_TEXT_COMPONENTS.has(match[1]) || NON_TEXT_RATING_INKS.has(text)
              ? NON_TEXT_MIN_RATIO
              : MIN_RATIO,
        });
      }
    }
  }

  return pairs;
}

const EMPTY_BOX_COMPONENTS = new Set([
  'checkbox',
  'input',
  'radio',
  'select',
  'switch',
  'textarea',
]);
// ki-progress is deliberately NOT here, and not because it has a label — it
// renders none (`label` becomes aria-label only), so at value=0 the only
// painted thing really is its rail. It is excluded because "the rail must
// clear 3:1 against the page" is provably self-defeating: on a white page the
// rail would need luminance <= 0.30, while keeping the brand indicator
// readable against that rail needs >= 0.578 or <= 0.0198. The only rail
// satisfying both is near-black. A progress bar is identified by the ratio
// between indicator and track — that is where the information is — so that is
// what PROGRESS_CONTRAST_PAIRS asserts instead.
// The component segment is matched on the FIRST word, so a component whose
// name extends an empty-box name would be pooled into it and measured against
// a rule written for the control itself — the same defect that silently files
// every --ki-icon-button-* pair under `icon` in the text sweep above. ki-radio-
// group is the only such name in the current inventory, and it publishes no
// colour cells today, so the trap is latent rather than live. It is guarded
// here rather than resolved from the component inventory because that module
// lives in scripts/lib, is async and pulls in typescript; this script is a
// synchronous, self-contained part of @kimen/tokens. Resolving it properly is
// the same change as replacing the `button` canary with an inventory-equality
// assertion, and belongs with it.
const SHADOWED_BY_EMPTY_BOX = new Set(['radio-group']);
// Literal transcription of the Figma frames assumed a single #ffffff canvas,
// which is how --ki-input-rest-border shipped at 1.19:1 against a fill
// identical to the page. A control must survive the surfaces it is actually
// dropped onto, not the one it was drawn on.
// A cell qualifies only if it declares an edge of its own — a `-border` or a
// `-track`. A `-bg` alone is a floating surface (ki-select's listbox), which is
// identified by elevation, not by a boundary, and is measured elsewhere.
const BOUNDARY_ROLE = /-(?:border|track)(?:-color)?$/u;
// A cell counts only the members painted WHENEVER that cell is active. A
// switch's `-thumb` qualifies; an `-indicator`, `-bar` or `-dot` does not,
// because its extent is data- or selection-dependent and can be zero. Counting
// those let a control certify itself with something nobody can see: with
// ki-progress at its default value=0 the indicator has zero width, yet it
// measured 4.49-5.02:1 and carried the cell while the rail a user actually
// sees sat at 1.05-1.18:1 (Codex review of #64).
const CELL_ROLE = /-(?:bg|border|track|thumb)(?:-color)?$/u;
// A filled field's indicator is a full, fixed bottom edge. Readout indicators
// still cannot certify their boundary because their extent can be zero.
const FIXED_INDICATOR_ROLE = /(?<=-filled)-indicator$/u;

export function controlBoundaryCells(declarations) {
  const cells = new Map();

  for (const name of declarations.keys()) {
    const component = name.match(/^--ki-([a-z][a-z0-9]*)-/u);
    if (component === null || !EMPTY_BOX_COMPONENTS.has(component[1])) {
      continue;
    }
    if ([...SHADOWED_BY_EMPTY_BOX].some((longer) => name.startsWith(`--ki-${longer}-`))) {
      continue;
    }
    // Disabled cells are exempt (WCAG 1.4.3 and 1.4.11 both exclude inactive
    // controls), exactly as the text sweep exempts them.
    if (/-disabled/u.test(name)) {
      continue;
    }
    const fixedIndicator = name.match(FIXED_INDICATOR_ROLE);
    const role = name.match(CELL_ROLE) ?? fixedIndicator;
    if (role === null) {
      continue;
    }
    const stem = name.slice(0, name.length - role[0].length);
    const cell = cells.get(stem) ?? { stem, members: [], hasEdge: false };
    cell.members.push(name);
    cell.hasEdge ||= BOUNDARY_ROLE.test(name) || fixedIndicator !== null;
    cells.set(stem, cell);
  }

  return [...cells.values()].filter((cell) => cell.hasEdge);
}

const READOUT_ROLE = /-(indicator|track)(?:-color)?$/u;

export function ratioReadoutPairs(declarations) {
  const stems = new Map();

  for (const name of declarations.keys()) {
    const role = name.match(READOUT_ROLE);
    const component = name.match(/^--ki-([a-z][a-z0-9]*)-/u);
    if (role === null || component === null || SEMANTIC_LAYERS.has(component[1])) {
      continue;
    }
    const stem = name.slice(0, name.length - role[0].length);
    const entry = stems.get(stem) ?? { stem };
    entry[role[1]] = name;
    stems.set(stem, entry);
  }

  return [...stems.values()].filter(
    (entry) => entry.indicator !== undefined && entry.track !== undefined,
  );
}

const PAGE_GRAPHIC_COMPONENTS = new Set(['indicator', 'scroller', 'status']);
// A ring is either the status cutout, which takes the page's own colour on
// purpose, or a focus ring; a track is the ground a thumb moves over. None of
// them is the mark.
const GROUND_ROLE = /-(?:ring|track)-color$/u;
export const MARK_ROLE = '-color';

export function pageGraphicMarks(declarations) {
  return [...declarations.keys()].filter((name) => {
    const component = name.match(/^--ki-([a-z][a-z0-9]*)-/u);
    return (
      component !== null &&
      PAGE_GRAPHIC_COMPONENTS.has(component[1]) &&
      name.endsWith(MARK_ROLE) &&
      !GROUND_ROLE.test(name)
    );
  });
}

export function stateWash(surface) {
  if (FAB_STATE_BG.test(surface)) {
    return surface.replace(/-bg$/u, '-overlay');
  }
  const primary = /^--ki-button-primary-[a-z]+-(hover|active)-bg$/u.exec(surface);
  if (primary) {
    return `--ki-button-primary-${primary[1]}-overlay`;
  }
  const filled = /^--ki-button-(secondary|tertiary)-neutral-(hover|active)-bg$/u.exec(surface);
  if (filled) {
    const [, variant, state] = filled;
    return `--ki-button-${state === 'active' ? 'secondary' : variant}-${state}-overlay`;
  }
  return null;
}

// WCAG 1.4.3 — the placeholder sweep.
//
// A placeholder is text. It is not the accessible name, and that is the one
// thing it is excused from: the example it shows ("name@example.com") still
// has to be readable by the person it was written for. It sat outside every
// sweep because its token is neither a `-bg` nor the `-fg` sibling of one, and
// shipped at 2.66-3.13:1 on the onmars light fills for exactly that reason.
//
// DERIVED, like every sweep here. A placeholder stands in for the value text,
// so it is read against the fills that text is painted on: the cells of
// componentPairs() under the placeholder's own stem. A state-scoped token
// (`--ki-input-rest-placeholder-fg`) resolves to its one cell; a component-wide
// one (`--ki-select-placeholder-fg`) to every state of the trigger. Disabled
// cells stay exempt, exactly as they are for the value text.
const PLACEHOLDER_ROLE = '-placeholder-fg';

export function placeholderCells(declarations) {
  const textFills = componentPairs(declarations).map((pair) => pair.surface);

  return [...declarations.keys()]
    .filter((name) => name.endsWith(PLACEHOLDER_ROLE) && !/-disabled-/u.test(name))
    .map((name) => {
      const stem = name.slice(0, name.length - PLACEHOLDER_ROLE.length);
      // The composer placeholder and writing status are drawn on the field.
      // Its sibling Send/Stop buttons and feedback have their own foreground
      // pairs, already swept independently by componentPairs().
      const fills = textFills.filter((fill) =>
        name === '--ki-prompt-input-placeholder-fg'
          ? fill === '--ki-prompt-input-bg'
          : fill.startsWith(`${stem}-`),
      );
      return { placeholder: name, fills };
    });
}
