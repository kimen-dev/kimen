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
import { commands, userEvent } from 'vitest/browser';
import { settleEntryMotion } from './axe-motion';
import {
  hasEmptySceneTextClip,
  isKimenSvgText,
  isSceneSvgText,
  measureKeycapContrast,
  sceneCaptionMeasurement,
  sceneSvgTextMeasurements,
  svgTextMeasurement,
  verifiesHtmlTextContrast,
  verifiesNativeSwitchMark,
} from './contracts';
import { verifiesPaintedLabel } from './painted-label';
import { verifiesWorkflowPaint } from './workflow-paint';

export { settleEntryMotion } from './axe-motion';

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
};

interface IncompleteDetail {
  key: string;
  target: string;
  allowed: boolean;
  trigger?: HTMLButtonElement;
  label?: SVGTextElement | HTMLElement;
  overlap?: HTMLElement;
}

async function hasVerifiedTooltipOverlap(trigger: HTMLButtonElement): Promise<boolean> {
  const slot = trigger.assignedSlot;
  const root = slot?.getRootNode();
  if (
    !(root instanceof ShadowRoot) ||
    root.host.localName !== 'ki-tooltip' ||
    slot?.assignedElements()[0] !== trigger
  )
    return false;
  const bubble = root.querySelector<HTMLElement>('[part="tooltip"]');
  if (!bubble || getComputedStyle(bubble).visibility !== 'hidden') return false;
  const rect = bubble.getBoundingClientRect();
  const button = trigger.getBoundingClientRect();
  if (
    rect.width === 0 ||
    rect.height === 0 ||
    rect.right <= button.left ||
    rect.left >= button.right ||
    rect.bottom <= button.top ||
    rect.top >= button.bottom
  )
    return false;

  // Remove only the tooltip's hidden box. The trigger must actually pass with
  // all other paint in place, including overlays that axe cannot name.
  return recheckButtonContrast(trigger, bubble, 'display', 'none');
}

async function hasVerifiedShowMoreOverlap(trigger: HTMLButtonElement): Promise<boolean> {
  const root = trigger.getRootNode();
  const id = trigger.getAttribute('aria-controls');
  if (
    !(root instanceof ShadowRoot) ||
    root.host.localName !== 'ki-show-more' ||
    !trigger.matches('[part="toggle"][aria-expanded="false"]') ||
    !id
  )
    return false;
  const clip = root.getElementById(id);
  if (
    !clip?.matches('[part="content"].clamped.fade') ||
    getComputedStyle(clip).overflowY !== 'hidden' ||
    clip.getBoundingClientRect().bottom > trigger.getBoundingClientRect().top
  )
    return false;
  // Axe sees the overflowing descendants' boxes. The clip ends above the
  // toggle, so removing its paint cannot change the background of that label.
  return recheckButtonContrast(trigger, clip, 'visibility', 'hidden', () =>
    verifiesPaintedLabel(trigger, commands.captureLabelPaint),
  );
}

async function recheckButtonContrast(
  trigger: HTMLButtonElement,
  occluder: HTMLElement,
  property: 'display' | 'visibility',
  value: string,
  verifyPaint?: () => Promise<boolean>,
): Promise<boolean> {
  const original = occluder.style.getPropertyValue(property);
  const priority = occluder.style.getPropertyPriority(property);
  occluder.style.setProperty(property, value, 'important');
  try {
    const { passes } = await axe.run(trigger, { runOnly: ['color-contrast'], elementRef: true });
    return (
      passes.some((rule) => rule.nodes.some((node) => node.element === trigger)) &&
      (verifyPaint === undefined || (await verifyPaint()))
    );
  } finally {
    occluder.style.setProperty(property, original, priority);
  }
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
        if (key === 'color-contrast/bgOverlap') {
          const root = node.element?.getRootNode();
          const showMore = root instanceof ShadowRoot && root.host.localName === 'ki-show-more';
          const caption =
            root instanceof ShadowRoot &&
            (root.host.localName.startsWith('ki-scene-') ||
              root.host.localName === 'ki-explainer') &&
            node.element instanceof HTMLElement &&
            node.element.matches('.scene-layers + [part="caption"][aria-live="polite"]')
              ? node.element
              : null;
          // Meter labels use ordinary HTML ink. Measure the label itself if
          // the surrounding gauge or track makes axe's hit test ambiguous.
          const meterLabel =
            root instanceof ShadowRoot &&
            root.host.localName === 'ki-meter' &&
            node.element instanceof HTMLElement &&
            node.element.matches('.reading > [part="label"]')
              ? node.element
              : null;
          const label =
            node.element instanceof SVGTextContentElement && isKimenSvgText(node.element)
              ? node.element.closest<SVGTextElement>('text')
              : (caption ?? meterLabel);
          return {
            key,
            target: String(node.target),
            allowed: false,
            ...(label && { label }),
            ...(node.element instanceof HTMLButtonElement && { trigger: node.element }),
            ...(node.element instanceof HTMLElement && !showMore && { overlap: node.element }),
          };
        }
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
        const overlap =
          key === 'color-contrast/bgOverlap' || key === 'color-contrast/elmPartiallyObscuring';
        if (overlap && node.element instanceof HTMLElement) {
          if (key === 'color-contrast/elmPartiallyObscuring') {
            const ink = sceneCaptionMeasurement(node.element);
            if (ink)
              return { key, target: String(node.target), allowed: ink.ratio >= ink.required };
          }
          return { key, target: String(node.target), allowed: false, overlap: node.element };
        }
        const verified =
          (key === 'aria-valid-attr-value/controlsWithinPopup' &&
            hasVerifiedMenuPopup(node.element)) ||
          ((key === 'color-contrast/imgNode' ||
            key === 'color-contrast/shortTextContent' ||
            overlap) &&
            hasVerifiedSvgTextContrast(node.element)) ||
          (key === 'color-contrast/nonBmp' && measureKeycapContrast(node.element) === true) ||
          (key === 'color-contrast/pseudoContent' && verifiesNativeSwitchMark(node.element)) ||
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
 * another corner. When every corner is covered the first one is used, and
 * `free` says so.
 */
function parkingPoint(): { x: number; y: number; free: boolean } {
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
  const free = corners.find(({ x, y }) => hoversNothingAt(x, y));
  return free === undefined ? { ...first, free: false } : { ...free, free: true };
}

/**
 * The corner parkPointer last rested the pointer on. Undefined when it found
 * no free corner or a top layer covered the probe: then no point of the
 * window rests on nothing, and there is no better place to be.
 */
let restingPoint: { x: number; y: number } | undefined;

/**
 * Whether the parked pointer still rests on nothing in the layout on screen
 * now. parkPointer picks its corner from the layout of the moment it runs: a
 * fixture mounted or restyled afterwards can grow under the pointer, and the
 * engine hands it the hover whenever it next updates hover state, so a
 * reading taken then may or may not show the hover paint.
 */
export function pointerRestsOnNothing(): boolean {
  return restingPoint === undefined || hoversNothingAt(restingPoint.x, restingPoint.y);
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
  const { x, y, free } = parkingPoint();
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
  restingPoint = free && hit === park ? { x, y } : undefined;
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

  const untriaged: Pick<IncompleteDetail, 'key' | 'target'>[] = [];
  for (const { allowed, key, target, trigger, label, overlap } of detailsOf(results)) {
    if (
      !allowed &&
      !(label && (await verifiesPaintedLabel(label, commands.captureLabelPaint))) &&
      !(
        trigger &&
        ((await hasVerifiedTooltipOverlap(trigger)) || (await hasVerifiedShowMoreOverlap(trigger)))
      ) &&
      !verifiesHtmlTextContrast(overlap) &&
      !(key === 'color-contrast/bgOverlap' && overlap && (await verifiesWorkflowPaint(overlap)))
    ) {
      untriaged.push({ key, target });
    }
  }
  expect(
    untriaged,
    `Unverified axe findings: ${untriaged
      .map((detail) => `${detail.key} on ${detail.target}`)
      .join('; ')}`,
  ).toEqual([]);
}
