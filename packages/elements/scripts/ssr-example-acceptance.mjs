// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFragment } from '@stencil/core/mock-doc';
import { catalogStructure } from '../../catalog/src/generated/catalog-structure.ts';
import { renderToString } from '../dist/hydrate/index.mjs';
import { documentedExamples, exampleFixtures } from './ssr-example-fixtures.mjs';

const inventory = JSON.parse(readFileSync(new URL('../generated/docs.json', import.meta.url)));
const options = { serializeShadowRoot: 'declarative-shadow-dom', removeUnusedStyles: false };
const seen = new Set();
const failures = [];

function documentHtml(markup) {
  return /^\s*(?:<!doctype\b|<html\b)/iu.test(markup)
    ? markup
    : `<!doctype html><html lang="en"><head><title>Example</title></head><body>${markup}</body></html>`;
}

function assertAuthoredErrors(authored, output) {
  for (const [index, control] of authored.querySelectorAll('[custom-error]').entries()) {
    const expected = control.getAttribute('custom-error')?.trim();
    if (
      !expected ||
      (control.hasAttribute('disabled') && control.getAttribute('disabled') !== 'false')
    )
      continue;
    const host = output.querySelectorAll('[custom-error]')[index];
    const shadow = host?.querySelector('template')?.content;
    const field = shadow?.querySelector('[aria-invalid="true"]');
    const message = shadow?.querySelector('[part="error"]:not([hidden])');
    assert.ok(field, `${control.localName} must announce the authored error`);
    assert.equal(message?.textContent?.trim(), expected, control.localName);
    assert.ok(
      field.getAttribute('aria-describedby')?.split(/\s+/u).includes(message.id),
      control.localName,
    );
  }
}

for (const { name, markup } of exampleFixtures) {
  const tags = new Set(
    Array.from(createFragment(markup).querySelectorAll('*'), (node) => node.localName),
  );
  for (const tag of tags) seen.add(tag);
  for (const fullDocument of [true, false]) {
    const input = fullDocument ? documentHtml(markup) : markup;
    try {
      const result = await renderToString(input, { ...options, fullDocument });
      assert.deepEqual(result.diagnostics, []);
      const output = createFragment(result.html);
      assertAuthoredErrors(authored, output);
      for (const tag of tags) {
        if (tag.startsWith('ki-')) {
          assert.ok(
            result.components.some((component) => component.tag === tag),
            `${tag} was not rendered`,
          );
          assert.ok(output.querySelector(tag), `${tag} is absent from the returned HTML`);
        }
      }
    } catch (error) {
      const reasons = error.errors?.map(({ messageText }) => messageText.split('\n')[0]) ?? [
        error.message,
      ];
      failures.push(
        `${name} (${fullDocument ? 'document' : 'fragment'}): ${[...new Set(reasons)].join(' | ')}`,
      );
    }
  }
}

const required = [
  ...new Set([
    ...Object.keys(catalogStructure.components),
    ...inventory.components.map(({ tag }) => tag),
  ]),
];
assert.deepEqual(
  required.filter((tag) => !seen.has(tag)),
  [],
  'Every catalog and published tag needs a real example',
);
assert.equal(failures.join('\n'), '', 'All documented examples must render without diagnostics');
console.log(
  `${String(documentedExamples.length)} documented HTML examples in two render modes (${String(required.length)} required tags)`,
);
