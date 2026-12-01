// @spec:265-scenes-things
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-lens.js';
import profile from './fixtures/references/lens/request-field/profile.json';
import input from './fixtures/references/lens/request-field/spec.json';
import { bounds, runThingsTests, type ThingsElement } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: { ...input, data: { finding: n === 2 ? 'X' : long, note: long } },
  time: 8.6,
  selector: '[part="field"] > rect',
  count: 240,
  async inspect(scene: ThingsElement, svg: SVGSVGElement) {
    for (const part of ['co', 'note']) {
      const text = svg.querySelector(`[part="${part}"] text`);
      expect(text?.textContent.trim().length, part).toBeGreaterThan(0);
    }
    const field = svg.querySelector('[part="field"]');
    const use = svg.querySelector<SVGUseElement>('[part="lens"] use');
    const clip = svg.querySelector<SVGClipPathElement>('[part="lens"] clipPath');
    const aperture = clip?.querySelector('circle');
    if (!field || !use || !clip || !aperture) throw new Error('Missing clipped Lens field');
    expect(use.getAttribute('href')).toBe(`#${field.id}`);
    expect(scene.shadowRoot?.getElementById(field.id)).toBe(field);
    expect(getComputedStyle(use.parentElement ?? use).clipPath).toContain(`#${clip.id}`);
    expect(aperture.r.baseVal.value).toBe(62);
    expect(bounds(svg, use).width).toBeGreaterThan(3 * 420);

    const mark = field.children[154];
    if (!mark) throw new Error('Missing finding in Lens field');
    await scene.seek(5.649);
    expect(getComputedStyle(mark).stroke).toBe('none');
    await scene.seek(6.399);
    expect(Number.parseFloat(getComputedStyle(mark).strokeWidth)).toBeGreaterThan(0);
    expect(getComputedStyle(mark).stroke).not.toBe('none');
    expect(getComputedStyle(mark).fill).not.toBe(getComputedStyle(mark).stroke);
    const callout = svg.querySelector('[part="co"]');
    expect(callout && getComputedStyle(callout).opacity).toBe('0');
  },
}));

runThingsTests({
  tag: 'ki-scene-lens',
  name: 'Lens',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/lens/request-field/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S19', 'S20', 'S21', 'S22', 'S23', 'S24'],
  invalid: { finding: 7, note: 'X'.repeat(61) },
  diagnostics: [
    'data.finding must be text',
    'data.note is longer than 60 characters',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 3, part: 'co', other: 'note', token: '--ki-scene-accent-text', target: 'text' },
  reference: [
    { part: 'lens', kind: 'circle', keys: ['r'], worldCenter: true, paint: ['fill'] },
    { part: 'co', kind: 'text', keys: ['x', 'y'] },
    { part: 'note', kind: 'text', keys: ['x', 'y'] },
  ],
});
