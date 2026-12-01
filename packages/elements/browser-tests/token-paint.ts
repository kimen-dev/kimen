import { expect } from 'vitest';

export function expectTokenPaint(
  host: HTMLElement,
  part: string,
  token: string,
  property: 'backgroundColor' | 'color',
): void {
  const node = host.shadowRoot?.querySelector(`[part~="${part}"]`);
  if (!node) throw new Error(`Missing component part ${part}`);
  const previous = getComputedStyle(node)[property];
  host.style.setProperty(token, 'rgb(35, 91, 123)');
  expect(getComputedStyle(node)[property]).toBe('rgb(35, 91, 123)');
  expect(previous).not.toBe('rgb(35, 91, 123)');
}
