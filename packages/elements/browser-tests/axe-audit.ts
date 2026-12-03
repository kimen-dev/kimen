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
import { activeElementThroughShadow } from '../src/utils/shadow-focus';
import {
  hasEmptySceneTextClip,
  isSceneSvgText,
  sceneCaptionMeasurement,
  sceneSvgTextMeasurements,
  svgTextMeasurement,
  textMeasurements,
  textPaintContrast,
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

function hasVerifiedButtonHoverWash(element: HTMLElement | undefined): boolean {
  if (!element) return false;
  const button = element.closest('button[part="button"], a[part="button"]');
  const root = button?.getRootNode();
  if (
    !button ||
    !(root instanceof ShadowRoot) ||
    !root.host.matches('ki-button:hover, ki-icon-button:hover')
  )
    return false;
  // Measure the flat wash composited over the actual background and ancestor paints.
  return (
    /^linear-gradient\(([a-z]+\([^)]+\)),\s*\1\)$/u.test(
      getComputedStyle(button).backgroundImage,
    ) && textPaintContrast(element) >= 4.5
  );
}

function hasVerifiedTooltipOverlap(
  element: HTMLElement | undefined,
  related: readonly axe.RelatedNode[] = [],
): boolean {
  if (!element) return false;
  const button = element.closest('button');
  const root = button?.getRootNode();
  const trigger =
    root instanceof ShadowRoot &&
    root.host.localName === 'ki-button' &&
    button?.matches('[part="button"]')
      ? root.host
      : button;
  const host = trigger?.parentElement;
  if (host?.localName !== 'ki-tooltip' || trigger?.assignedSlot?.name !== '') return false;
  const bubble = host.shadowRoot?.querySelector('[part="tooltip"]');
  if (!bubble || getComputedStyle(bubble).visibility !== 'hidden') return false;
  if (related.length > 0 && related.every((node) => node.element === bubble)) return true;
  // Axe can return bgOverlap before collecting its related background nodes.
  // Measure the actual trigger's paint and keep findings with a visible obscurer.
  return (
    textPaintContrast(element) >= 4.5 &&
    related.every(
      ({ element: obscurer }) =>
        !obscurer?.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    )
  );
}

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

function isDiagramSvgLabel(element: Element): boolean {
  const root = element.getRootNode();
  return (
    element instanceof SVGTextElement &&
    root instanceof ShadowRoot &&
    root.host.localName === 'ki-diagram' &&
    element.matches('svg[part="diagram"] text:is(.node-label, .edge-label)')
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
  if (!plotLabel && !isDiagramSvgLabel(element)) return false;
  // Axe cannot infer the background of SVG text or judge single-character
  // ticks. Cell labels use the chart surface as a halo over the cell fill.
  const { ratio, required } = svgTextMeasurement(element);
  return ratio >= required;
}

function hasVerifiedKeycapContrast(glyph: HTMLElement | undefined): boolean {
  const root = glyph?.getRootNode();
  if (
    !glyph?.matches('kbd[part="key"] > span[aria-hidden="true"]') ||
    !(root instanceof ShadowRoot) ||
    root.host.localName !== 'ki-kbd' ||
    !/^[⌘⌃⌥⇧↵]$/u.test(glyph.textContent)
  ) {
    return false;
  }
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
          (isSceneSvgText(node.element) ||
            (key === 'color-contrast/bgOverlap' && isDiagramSvgLabel(node.element)))
        ) {
          // Diagram labels overlap by design. Sample the painted shape and the edge halo.
          // Light example ratios are 18.06:1 (box), 15.89:1 (decision), 6.93:1 (halo).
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
          (key === 'frame-tested/unspecified' && isNamedArtifactPreview(node.element)) ||
          (key === 'color-contrast/bgGradient' && hasVerifiedButtonHoverWash(node.element)) ||
          (key === 'color-contrast/bgOverlap' &&
            hasVerifiedTooltipOverlap(node.element, check.relatedNodes));
        return { key, target: String(node.target), allowed: verified };
      }),
    ),
  );
}

function verifiesAppShellSkipLink(link: Element | undefined): boolean {
  if (!(link instanceof HTMLAnchorElement) || !link.matches('a[part="skip"][href="#main"]')) {
    return false;
  }
  const root = link.getRootNode();
  if (!(root instanceof ShadowRoot) || root.host.localName !== 'ki-app-shell') return false;

  // axe-core 4.14.1 axe.js:28725 exempts skip links only when the target resolves.
  // axe.js:20164–20168 looks up the fragment in the document, which misses the
  // shell's shadow #main. Verify its activation against the actual landmark.
  const frameMain = root.getElementById('main');
  if (!frameMain?.matches('[part="main"]')) return false;
  const main = root.host.querySelector(':scope > main:not([slot])') ?? frameMain;
  if (!main.matches('main:not([role]), [role="main"]')) return false;

  const doc = link.ownerDocument;
  const previous = activeElementThroughShadow(doc);
  const view = doc.defaultView;
  const left = view?.scrollX ?? 0;
  const top = view?.scrollY ?? 0;
  try {
    link.focus({ preventScroll: true });
    if (!link.matches(':focus')) return false;
    link.click();
    return !link.matches(':focus') && main.matches(':focus-within');
  } finally {
    if (previous instanceof HTMLElement || previous instanceof SVGElement) {
      previous.focus({ preventScroll: true });
    }
    const active = activeElementThroughShadow(doc);
    if (active !== previous && (active instanceof HTMLElement || active instanceof SVGElement)) {
      active.blur();
    }
    if (view && (view.scrollX !== left || view.scrollY !== top)) {
      view.scrollTo({ left, top, behavior: 'instant' });
    }
  }
}

export async function auditAccessibility(
  context: Parameters<typeof axe.run>[0] = document.body,
): Promise<{ violations: axe.Result[]; untriaged: IncompleteDetail[] }> {
  await settleEntryMotion();
  const results = await axe.run(context, { elementRef: true });
  return {
    violations: results.violations.flatMap((violation) => {
      if (violation.id !== 'region') return [violation];
      const nodes = violation.nodes.filter(({ element }) => !verifiesAppShellSkipLink(element));
      return nodes.length ? [{ ...violation, nodes }] : [];
    }),
    untriaged: detailsOf(results).filter((detail) => !detail.allowed),
  };
}
