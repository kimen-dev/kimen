// Shared axe assertion.
//
// Every browser spec used to assert `results.violations` and drop
// `results.incomplete` on the floor. `incomplete` is not "passed" — it is
// "axe could not decide", and for a shadow-DOM component library that is
// exactly where the interesting cases land: text over a gradient, a trigger
// overlapped by its own popup, a colour axe cannot resolve to a pixel.
//
// Dropping it silently means the accessibility gate reports green on the
// findings it understands least. This helper asserts BOTH, and allows an
// incomplete finding through only when axe is structurally unable to decide
// AND something else in this repository measures the same pixels.
import axe from 'axe-core';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
  hasEmptySceneTextClip,
  isSceneSvgText,
  sceneCaptionMeasurement,
  sceneSvgTextMeasurements,
  svgTextMeasurement,
  textMeasurements,
} from './contracts';

/**
 * Upper bound on waiting for entry micro-motion, not an assertion: on expiry
 * the scan proceeds and reports whatever it sees.
 */
const ENTRY_MOTION_SETTLE_DEADLINE_MS = 4000;

/**
 * How long a running animation gets to resolve `finished` before it is
 * declared stalled and jumped to its end state. Entry micro-motion is
 * 150–600ms by token; anything still running after this grace is not
 * animating, it is stuck (issue #105).
 */
const STALLED_ANIMATION_GRACE_MS = 750;

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

/**
 * Every animation running anywhere under document.body, shadow trees
 * included. Not document.getAnimations(): measured in this Chromium, it
 * returns nothing for an animation whose target lives in a shadow root —
 * only an element inside the shadow tree sees its own animations.
 */
function treeAnimations(): Animation[] {
  const found = new Set<Animation>();
  const collect = (element: Element): void => {
    for (const animation of element.getAnimations({ subtree: true })) {
      found.add(animation);
    }
  };
  collect(document.body);
  const walk = (node: ParentNode): void => {
    for (const element of node.querySelectorAll('*')) {
      const shadow = element.shadowRoot;
      if (shadow !== null) {
        for (const child of shadow.children) {
          collect(child);
        }
        walk(shadow);
      }
    }
  };
  walk(document.body);
  return [...found];
}

/**
 * Let entry micro-motion finish before axe reads pixels.
 *
 * The fidelity pass gave components decorative entrance animations (Art. V)
 * that fade in from opacity 0. axe multiplies that transient opacity into
 * both foreground and background, so a scan taken mid-flight reports colour
 * pairs no resting user ever sees (e.g. high-em #0a0c11 blended to #c8c8c9)
 * and fails contrast on them. The resting state is the design fact under
 * test. Indeterminate loops (ki-progress) never finish and are left out.
 */
export async function settleEntryMotion(): Promise<void> {
  const deadline = Date.now() + ENTRY_MOTION_SETTLE_DEADLINE_MS;
  // A calm streak of two checks two frames apart: an entrance triggered by a
  // late render pass can START after a first clean check, and a scan taken
  // then sees a tree fading in from opacity 0 (axe reports the blended
  // colours — e.g. "equalRatio", fg identical to bg — for a frame no
  // resting user ever sees).
  let calm = false;
  for (;;) {
    const running = treeAnimations().filter(
      (animation) =>
        animation.playState === 'running' && animation.effect?.getTiming().iterations !== Infinity,
    );
    if (Date.now() >= deadline) {
      return;
    }
    if (running.length === 0) {
      if (calm) {
        return;
      }
      calm = true;
      await nextFrame();
      await nextFrame();
      continue;
    }
    calm = false;
    // `finished` can stall forever when an animation sticks in `running`
    // (observed on loaded CI runners with the dialog's backdrop /
    // focus-shadow transitions — issue #105). Waiting out the deadline both
    // burns the test budget and still scans mid-flight, so past the grace a
    // stalled animation is jumped to its end state: the resting state is the
    // design fact under test either way. `cancel()` is the fallback for the
    // cases `finish()` rejects (playbackRate 0, infinite effect end) — for
    // an entry transition the underlying style IS the resting state.
    await Promise.race([
      Promise.allSettled(running.map((animation) => animation.finished)),
      new Promise((resolve) =>
        setTimeout(
          resolve,
          Math.min(STALLED_ANIMATION_GRACE_MS, Math.max(0, deadline - Date.now())),
        ),
      ),
    ]);
    for (const animation of running) {
      if (animation.playState === 'running') {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      }
    }
    await nextFrame();
  }
}

/**
 * Reasons axe reports as undecidable, each paired with the instrument that
 * does decide. An entry here is a promise, not a shrug: if the named
 * instrument stops covering the case, the entry is a lie and must go.
 *
 * Keyed by `${ruleId}/${messageKey}` — the message key is axe's own name for
 * WHY it gave up, so a rule that starts failing for a different reason is not
 * silently covered by an allowance written for another one.
 */
const UNDECIDABLE: Readonly<Record<string, string>> = {
  'color-contrast/bgGradient':
    'ki-button hover states only. axe gives up on any `background-image: linear-gradient(...)`, but this gradient is DEGENERATE — the button surface sheet (ki-button.surface.css, shared with ki-icon-button) builds it as linear-gradient(var(--_ki-button-overlay), var(--_ki-button-overlay)), two stops of one custom property, i.e. a flat hover wash over a solid background-color. There is no gradation to sample. What IS measured: check-contrast.mjs holds every `-hover-fg` against its `-hover-bg` at 4.5:1. What is NOT, and this allowance exists to say so out loud: nobody composites the wash on top. The token carrying it is keyed per variant+state (--ki-button-secondary-hover-overlay) while the fill is keyed per variant+tone+state, so no sibling lookup reaches it. A one-off derivation was run over all four theme x scheme combos and found TWO cells, each painted by ki-button and ki-icon-button alike, that fall under AA once the wash is composited: --ki-button-secondary-danger-hover at 4.80 -> 4.49 (onmars light, 3% black wash), and --ki-button-secondary-success-hover at 5.36 -> 4.49 (material3 dark, 8% #e6e0e9 wash). It is NOT wired in, because every lever that fixes it is founder-gated: the hover label is the shared semantic role ki.text.<tone>-high-em, and the audit already holds an open decision to move tone text from 700 to 600 — which measures 3.49 on the same washed tint, worse. See the audit tone-ramp decision.',
  'color-contrast/bgOverlap':
    'ki-tooltip triggers only. axe refuses when another element overlaps the text; here it is the tooltip bubble, which sits at visibility: hidden over its own trigger in the rest state and therefore paints nothing at all. The trigger is a plain <button> on the page surface, and bare-page.browser.spec.ts measures exactly that pair by reading computed colour and compositing up the flat tree rather than inferring from geometry.',
};

interface IncompleteDetail {
  key: string;
  target: string;
  allowed: boolean;
}

function hasVerifiedMenuPopup(control: HTMLElement | undefined): boolean {
  if (
    !control?.matches('button, [role="button"]') ||
    control.getAttribute('aria-haspopup') !== 'menu'
  ) {
    return false;
  }
  const directId = control.getAttribute('aria-controls');
  const root = control.getRootNode();
  const trigger = directId ? control : root instanceof ShadowRoot ? root.host : null;
  const tree = trigger?.getRootNode();
  const id = trigger?.getAttribute('aria-controls');
  if (!trigger?.id || !id || !(tree instanceof Document || tree instanceof ShadowRoot)) {
    return false;
  }
  const menu = tree.getElementById(id);
  if (menu?.localName !== 'ki-menu' || menu.getAttribute('anchor') !== trigger.id) {
    return false;
  }
  const targets = control.ariaControlsElements;
  if (!directId && (targets?.length !== 1 || targets[0] !== menu)) {
    return false;
  }
  const popup = menu.shadowRoot?.querySelector('[part="popup"][popover]');
  return Boolean(
    popup?.querySelector('[role="menu"]') &&
      control.getAttribute('aria-expanded') === String(popup.matches(':popover-open')),
  );
}

function hasVerifiedSvgTextContrast(element: Element | undefined): boolean {
  if (!(element instanceof SVGTextElement)) return false;
  const root = element.getRootNode();
  if (!(root instanceof ShadowRoot)) return false;
  const plotLabel =
    root.host.localName === 'ki-chart' &&
    element.matches(
      '[part="plot"] svg[aria-hidden="true"] :is(.tick, .direct, .total, .cell-status, .cell-step)',
    );
  const diagramLabel =
    root.host.localName === 'ki-diagram' &&
    element.matches('svg[part="diagram"] :is(.node-label, .edge-label)');
  if (!plotLabel && !diagramLabel) return false;
  // Axe cannot infer the background of SVG text or judge single-character
  // ticks. Cell labels use the chart surface as a halo over the cell fill.
  const { ratio, required } = svgTextMeasurement(element);
  return ratio >= required;
}

function hasVerifiedKeycapContrast(glyph: HTMLElement | undefined): boolean {
  const root = glyph?.getRootNode();
  if (!glyph || !(root instanceof ShadowRoot) || root.host.localName !== 'ki-kbd') return false;
  const modifier =
    glyph.matches('kbd[part="key"] > span[aria-hidden="true"]') &&
    /^[⌘⌃⌥⇧↵]$/u.test(glyph.textContent);
  const arrow = glyph.matches('kbd[part="key"]') && /^[↑↓]$/u.test(glyph.textContent);
  if (!modifier && !arrow) return false;
  // Axe stops before measuring a symbol-only text run. Measure the painted
  // glyph against the keycap and the surfaces behind it.
  const [ink] = textMeasurements(glyph);
  return ink !== undefined && ink.ratio >= ink.required;
}

function isNamedArtifactPreview(frame: HTMLElement | undefined): boolean {
  if (!(frame instanceof HTMLIFrameElement)) return false;
  const root = frame.getRootNode();
  // Axe can audit the frame element, while the empty sandbox makes its
  // document opaque to the parent. Artifact S3 and S7 pin this boundary.
  return (
    root instanceof ShadowRoot &&
    root.host.localName === 'ki-artifact' &&
    frame.closest('[part="body"]') !== null &&
    frame.getAttribute('sandbox') === '' &&
    frame.title.trim().length > 0
  );
}

interface AxeFixtureOptions {
  keepPointer?: boolean;
}

function detailsOf(results: axe.AxeResults): IncompleteDetail[] {
  const frames = new Map<SVGSVGElement, ReturnType<typeof sceneSvgTextMeasurements>>();
  return results.incomplete.flatMap((finding) =>
    finding.nodes.flatMap((node) =>
      [...node.any, ...node.all, ...node.none].map((check) => {
        const messageKey =
          typeof check.data === 'object' && check.data !== null && 'messageKey' in check.data
            ? String((check.data as { messageKey?: unknown }).messageKey)
            : 'unspecified';
        const key = `${finding.id}/${messageKey}`;
        // Axe asks for manual review whenever an invoker has both popup and
        // controls semantics, even when the reference is valid. Verify the
        // actual menu reference and expanded state on the reported control.
        if (
          finding.id === 'color-contrast' &&
          node.element instanceof SVGTextContentElement &&
          node.element.ownerSVGElement &&
          isSceneSvgText(node.element)
        ) {
          if (hasEmptySceneTextClip(node.element))
            return { key, target: String(node.target), allowed: true };
          const svg = node.element.ownerSVGElement;
          const measure = frames.get(svg) ?? sceneSvgTextMeasurements(svg);
          frames.set(svg, measure);
          const { ratio, required } = measure(node.element);
          return { key, target: String(node.target), allowed: ratio >= required };
        }
        if (key === 'color-contrast/elmPartiallyObscuring' && node.element instanceof HTMLElement) {
          const ink = sceneCaptionMeasurement(node.element);
          if (ink) return { key, target: String(node.target), allowed: ink.ratio >= ink.required };
        }
        const verified =
          (key === 'aria-valid-attr-value/controlsWithinPopup' &&
            hasVerifiedMenuPopup(node.element)) ||
          ((key === 'color-contrast/imgNode' || key === 'color-contrast/shortTextContent') &&
            hasVerifiedSvgTextContrast(node.element)) ||
          (key === 'color-contrast/nonBmp' && hasVerifiedKeycapContrast(node.element)) ||
          (key === 'frame-tested/unspecified' && isNamedArtifactPreview(node.element));
        return { key, target: String(node.target), allowed: verified || key in UNDECIDABLE };
      }),
    ),
  );
}

/** Half the side of the parking probe, and its distance from the window edge. */
const PARK_INSET = 4;

/**
 * What a resting pointer would hover at a point: a custom element (every
 * Kimen component and whatever it hosts, light or shadow) or a native
 * control, the two things a fixture paints a hover state on.
 */
const HOVER_PAINT =
  'a[href], area[href], button, input, select, textarea, summary, label, [tabindex]';

function hoversNothingAt(x: number, y: number): boolean {
  for (let node = document.elementFromPoint(x, y); node !== null; node = node.parentElement) {
    if (node.localName.includes('-') || node.matches(HOVER_PAINT)) {
      return false;
    }
  }
  return true;
}

/**
 * Where to park: the first corner of the window the pointer can rest on
 * without hovering anything. The block-end, inline-end corner comes first,
 * as it always has; a fixture large enough to cover it sends the pointer to
 * another corner. When every corner is covered the first one is used.
 */
function parkingPoint(): { x: number; y: number } {
  const { clientHeight, clientWidth } = document.documentElement;
  const start = PARK_INSET;
  const end = clientWidth - PARK_INSET;
  const rtl = getComputedStyle(document.body).direction === 'rtl';
  const [inlineEnd, inlineStart] = rtl ? [start, end] : [end, start];
  const bottom = clientHeight - PARK_INSET;
  const top = PARK_INSET;
  const first = { x: inlineEnd, y: bottom };
  const corners = [
    first,
    { x: inlineStart, y: bottom },
    { x: inlineEnd, y: top },
    { x: inlineStart, y: top },
  ];
  return corners.find(({ x, y }) => hoversNothingAt(x, y)) ?? first;
}

/**
 * Rest the pointer on a transient corner probe (the ki-card hover-test
 * pattern). The pointer position persists across spec files, and the
 * fidelity pass gave components real hover paint — a pointer that happens to
 * rest where a fixture mounts holds it in its hover state, whose paint is
 * exactly what axe then refuses to reason about (the list-item ::after wash
 * reports as "pseudoContent"). An axe scan is a rest-state claim unless the
 * caller says otherwise.
 *
 * The probe goes where removing it leaves the pointer over nothing hoverable.
 * Once the probe is gone the pointer rests on whatever was under it, and
 * Chromium, Firefox and WebKit all hand the hover to that (measured). In the
 * contract audit the ki-card gallery runs to the bottom of the 896px window:
 * on macOS its last card, the clickable one, stops 9px above the corner the
 * probe used to take, and with Linux text metrics it covered it. Release dry
 * run 44750568442 audited that card under its hover wash on Firefox and
 * WebKit, which axe reports as pseudoContent; a 870px window reproduces it
 * on macOS in all three engines.
 */
export async function parkPointer(): Promise<void> {
  const { x, y } = parkingPoint();
  const park = document.createElement('div');
  // Physical offsets: the point comes from hit testing, in window pixels.
  park.style.cssText = [
    'position:fixed',
    `left:${String(x - PARK_INSET)}px`,
    `top:${String(y - PARK_INSET)}px`,
    `inline-size:${String(2 * PARK_INSET)}px`,
    `block-size:${String(2 * PARK_INSET)}px`,
  ].join(';');
  document.body.append(park);
  // An open top layer (modal dialog, popover) covers the probe, and a hover
  // that can never become actionable is not "best-effort": Playwright retries
  // it for the whole action timeout, which tracks the test budget — measured
  // eating 119s of a 120s test while the axe scan itself took 45ms (issue
  // #105, the actual cause of the ki-dialog scan timeouts). The same top
  // layer keeps the content below out of reach of a stray resting pointer,
  // so when the probe is not the hit target there is nothing to park away
  // from — skip instead of paying the timeout for a hover that cannot land.
  const rect = park.getBoundingClientRect();
  const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  // Recreating the probe under an already parked pointer makes it :hover
  // immediately. Avoid another Playwright action in that case: matrix tests
  // call this helper dozens of times, and repeated no-op locator actions can
  // consume the entire per-test deadline.
  if (hit === park && !park.matches(':hover')) {
    await userEvent.hover(park).catch(() => undefined);
  }
  park.remove();
}

/**
 * Assert a context is free of axe violations AND free of undecidable findings
 * outside the triage table above.
 *
 * `keepPointer` is for the scans whose SUBJECT is held open by the hover
 * (ki-tooltip's shown-by-hover states): parking would dismiss the very state
 * under audit.
 */
/**
 * The native buttons a fixture puts in a component's light DOM (a dialog's
 * footer actions, a form's submit button). The user agent paints them, not
 * the theme: no Kimen token reaches their face or their text, and Linux
 * WebKit paints a button in a dark color scheme white on light grey (1.81:1).
 * Audits of what Kimen paints leave them out; the components' own controls,
 * in their shadow roots, are not found here and stay in every audit.
 */
export function userAgentControls(root: ParentNode): Element[] {
  return [
    ...root.querySelectorAll(
      'button, input[type="button"], input[type="submit"], input[type="reset"]',
    ),
  ];
}

export async function expectAccessible(
  context: Parameters<typeof axe.run>[0] = document.body,
  options: AxeFixtureOptions = {},
): Promise<void> {
  if (options.keepPointer !== true) {
    await parkPointer();
  }
  await settleEntryMotion();
  const results = await axe.run(context, { elementRef: true });
  expect(results.violations).toEqual([]);

  const untriaged = detailsOf(results).filter((detail) => !detail.allowed);
  expect(
    untriaged,
    `Unverified axe findings: ${untriaged
      .map((detail) => `${detail.key} on ${detail.target}`)
      .join('; ')}`,
  ).toEqual([]);
}
