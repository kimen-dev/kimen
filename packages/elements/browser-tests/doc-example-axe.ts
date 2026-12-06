import axe from 'axe-core';
import { activeElementThroughShadow } from '../src/utils/shadow-focus';
import {
  type AxeFinding,
  axeFindingKey,
  type ExampleLocation,
  reviewAxeFindings,
} from './axe-known-findings';
import { settleEntryMotion } from './axe-motion';
import {
  exampleSvgTextMeasurements,
  isKimenSvgText,
  measureKeycapContrast,
  verifiesHtmlTextContrast,
} from './contracts';
import type { CapturePaint } from './doc-example-command';
import { verifiesPaintedLabel } from './painted-label';

function axeCheckMessageKey(data: unknown): string {
  return typeof data === 'object' && data !== null && 'messageKey' in data
    ? String(data.messageKey)
    : 'unspecified';
}

/** Undefined means the finding is outside the SVG contrast check's scope. */
function svgTextContrastAudit() {
  const frames = new Map<SVGSVGElement, ReturnType<typeof exampleSvgTextMeasurements>>();
  return (rule: string, element: Element | undefined): boolean | undefined => {
    if (
      rule !== 'color-contrast' ||
      !(element instanceof SVGTextContentElement) ||
      !element.ownerSVGElement ||
      !isKimenSvgText(element)
    ) {
      return undefined;
    }

    const svg = element.ownerSVGElement;
    const measure = frames.get(svg) ?? exampleSvgTextMeasurements(svg);
    frames.set(svg, measure);
    const { ratio, required } = measure(element);
    return ratio >= required;
  };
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

/** Collect all findings, with only the verified app-shell skip link excused. */
async function auditAxe(context: Parameters<typeof axe.run>[0]): Promise<axe.AxeResults> {
  await settleEntryMotion();
  const results = await axe.run(context, { elementRef: true });
  return {
    ...results,
    violations: results.violations.flatMap((violation) => {
      if (violation.id !== 'region') return [violation];
      const nodes = violation.nodes.filter(({ element }) => !verifiesAppShellSkipLink(element));
      return nodes.length ? [{ ...violation, nodes }] : [];
    }),
  };
}

export async function auditExampleAccessibility(
  context: Parameters<typeof axe.run>[0],
  location?: ExampleLocation,
  capture?: CapturePaint,
): Promise<string[]> {
  const findings = exampleFindings(await auditAxe(context));
  for (const finding of findings) {
    if (finding.overlapLabel) {
      const label = finding.overlapLabel.closest<SVGTextElement>('text');
      finding.contrast =
        label !== null && capture !== undefined && (await verifiesPaintedLabel(label, capture));
    }
  }
  const { unresolved, stale } = reviewAxeFindings(
    location,
    findings.filter(({ contrast }) => contrast === undefined),
  );
  return [
    ...findings.filter(({ contrast }) => contrast === false).map(({ diagnostic }) => diagnostic),
    ...unresolved.map(({ diagnostic }) => diagnostic),
    ...stale.map(
      ({ rule, check, selector }) =>
        `Stale axe exception ${axeFindingKey(rule, check)} on ${JSON.stringify(selector)}`,
    ),
  ];
}

function exampleFindings({ violations, incomplete }: axe.AxeResults): (AxeFinding & {
  diagnostic: string;
  contrast: boolean | undefined;
  overlapLabel?: SVGTextContentElement;
})[] {
  const measureSvg = svgTextContrastAudit();
  return [
    ...violations.flatMap(({ id, nodes }) =>
      nodes.map(({ target, failureSummary, element }) => ({
        key: id,
        target,
        contrast: measureSvg(id, element),
        diagnostic: `axe ${id} on ${target.join(' ')}: ${failureSummary ?? ''}`,
      })),
    ),
    ...incomplete.flatMap(({ id, nodes }) => {
      if (!nodes.length) {
        return [
          {
            key: axeFindingKey(id, 'unspecified'),
            target: [],
            contrast: undefined,
            diagnostic: `Unverified axe finding ${id} without a node`,
          },
        ];
      }
      return nodes.flatMap(({ target, any, all, none, element }) => {
        const checks = [...any, ...all, ...none];
        return (checks.length ? checks : [undefined]).map((check) => {
          const key = axeFindingKey(id, axeCheckMessageKey(check?.data));
          const overlapLabel =
            key === 'color-contrast/bgOverlap' &&
            element instanceof SVGTextContentElement &&
            isKimenSvgText(element)
              ? element
              : undefined;
          const htmlOverlap =
            key === 'color-contrast/bgOverlap' ||
            key === 'color-contrast/elmPartiallyObscured' ||
            key === 'color-contrast/elmPartiallyObscuring';
          return {
            key,
            target,
            ...(overlapLabel && { overlapLabel }),
            contrast:
              (overlapLabel ? undefined : measureSvg(id, element)) ??
              (key === 'color-contrast/nonBmp' ? measureKeycapContrast(element) : undefined) ??
              (htmlOverlap && !overlapLabel && verifiesHtmlTextContrast(element)
                ? true
                : undefined),
            diagnostic: `Unverified axe finding ${key} on ${JSON.stringify(target)}`,
          };
        });
      });
    }),
  ];
}
