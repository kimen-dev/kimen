// Checks from the design system's component rules: one place to read what the
// rules ask for, so every component family is measured the same way. Each
// expected value comes from the semantic token painted on a probe beside the
// subject, so nested themes, schemes and preference modes are respected.
import { expect } from 'vitest';

function painted(beside: Element, property: 'boxShadow' | 'color', value: string): string {
  const probe = document.createElement('span');
  probe.style[property] = value;
  const root = beside.getRootNode();
  (root instanceof ShadowRoot ? root : document.body).append(probe);
  const result = getComputedStyle(probe)[property];
  probe.remove();
  return result;
}

/**
 * Rule 7, focus: a solid 2px ring at a 2px offset plus the focus glow. Rows and
 * scroll regions that clip their overflow draw the ring inside instead
 * (`inset`), where a glow would be cut.
 */
export function expectFocusRing(
  subject: Element,
  { inset = false, pseudo }: { inset?: boolean; pseudo?: string } = {},
): void {
  const style = getComputedStyle(subject, pseudo);
  expect(style.outlineStyle, 'focus ring style').toBe('solid');
  expect(style.outlineWidth, 'focus ring width').toBe('2px');
  expect(style.outlineColor, 'focus ring colour').toBe(
    painted(subject, 'color', 'var(--ki-focus-ring-color)'),
  );
  if (inset) {
    expect(Number.parseFloat(style.outlineOffset), 'inset focus ring').toBeLessThan(0);
    return;
  }
  expect(style.outlineOffset, 'focus ring offset').toBe('2px');
  expect(style.boxShadow, 'focus glow').toContain(
    painted(subject, 'boxShadow', 'var(--ki-focus-primary)'),
  );
}

/** Rule 4: on the page, the card surface with a hairline, a 14px corner and no shadow. */
export function expectCardSurface(subject: Element): void {
  const style = getComputedStyle(subject);
  expect(style.backgroundColor, 'card surface').toBe(
    painted(subject, 'color', 'var(--ki-card-bg)'),
  );
  expect(style.borderTopWidth, 'hairline').toBe('1px');
  expect(style.borderTopColor, 'hairline colour').toBe(
    painted(subject, 'color', 'var(--ki-outline-low-em)'),
  );
  expect(style.borderTopLeftRadius, 'container corner').toBe('14px');
  expect(style.boxShadow, 'no shadow on the page').toBe('none');
}

/** Rule 6 in onmars: body text is 500, labels and controls are 600. */
export function expectTextWeight(subject: Element, role: 'body' | 'control'): void {
  expect(getComputedStyle(subject).fontWeight, `${role} weight`).toBe(
    role === 'body' ? '500' : '600',
  );
}
