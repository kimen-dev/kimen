import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  collectSchemeDeclarations,
  CONTEXTS,
  contrastRatio,
  resolveColour,
} from './check-contrast.mjs';

const css = (name) => readFileSync(new URL(`../dist/css/${name}`, import.meta.url), 'utf8');
const onmars = css('tokens.css');

for (const [theme, sheet] of [
  ['onmars', onmars],
  ['material3', onmars + '\n' + css('tokens.material3.css')],
]) {
  for (const { name, activation } of CONTEXTS) {
    for (const [scheme, declarations] of Object.entries(
      collectSchemeDeclarations(sheet, activation),
    )) {
      test(`${theme}/${scheme}/${name}: context series differ in relative lightness and have a contrasting boundary`, () => {
        const series = [1, 2, 3].map((index) =>
          resolveColour(`--ki-context-meter-series-${index}`, declarations),
        );
        const separator = resolveColour('--ki-context-meter-track-color', declarations);
        for (const [index, color] of series.entries()) {
          assert.ok(color, `missing series ${index + 1}`);
          for (const other of series.slice(index + 1))
            assert.ok(contrastRatio(color, other) > 1, 'series have the same relative lightness');
          assert.ok(
            separator && contrastRatio(color, separator) >= 3,
            `separator at series ${index + 1}`,
          );
        }
      });
    }
  }
}
