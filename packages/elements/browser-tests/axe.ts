import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { auditAccessibility } from './axe-audit';

export { settleEntryMotion } from './axe-audit';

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

interface AxeFixtureOptions {
  keepPointer?: boolean;
}

export async function expectAccessible(
  context: Parameters<typeof auditAccessibility>[0] = document.body,
  options: AxeFixtureOptions = {},
): Promise<void> {
  if (options.keepPointer !== true) {
    await parkPointer();
  }
  const { violations, untriaged } = await auditAccessibility(context);
  expect(violations).toEqual([]);

  expect(
    untriaged,
    `Unverified axe findings: ${untriaged
      .map((detail) => `${detail.key} on ${detail.target.join(',')}`)
      .join('; ')}`,
  ).toEqual([]);
}
