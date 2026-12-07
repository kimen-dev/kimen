import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

it('keeps the static ranking SVG renderer out of the shipped native chart chunks', () => {
  const dist = new URL('../dist/', import.meta.url);
  const plotEntry = readFileSync(new URL('shared/chart-plot.js', dist), 'utf8');
  const chunks = new URL('chunks/', dist);
  const output = readdirSync(chunks)
    .filter((name) => name.endsWith('.js'))
    .map((name) => readFileSync(new URL(name, chunks), 'utf8'));
  expect(output.some((source) => source.includes('function drawPlot('))).toBe(true);
  expect(plotEntry).not.toContain('drawBarList');
  expect(output.some((source) => source.includes('function drawBarList('))).toBe(false);
});
