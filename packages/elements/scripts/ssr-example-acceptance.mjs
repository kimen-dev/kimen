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

const nativeValueFields = {
  'ki-input': 'input',
  'ki-textarea': 'textarea',
  'ki-code-input': 'input',
  'ki-switch': 'input',
  'ki-checkbox': 'input',
};

function assertFieldDefaults(authored, output) {
  for (const [tag, selector] of Object.entries(nativeValueFields)) {
    const hosts = output.querySelectorAll(tag);
    for (const [index, control] of authored.querySelectorAll(tag).entries()) {
      if (!control.hasAttribute('value') && !control.hasAttribute('checked')) continue;
      const field = hosts[index]?.querySelector('template')?.content.querySelector(selector);
      assert.ok(field, tag);
      if (control.hasAttribute('value')) {
        const value = control.getAttribute('value').replace(/\r\n?/gu, '\n');
        assert.equal(
          selector === 'textarea' ? field.textContent : field.getAttribute('value'),
          value,
          tag,
        );
      }
      if (control.hasAttribute('checked')) {
        assert.equal(
          field.hasAttribute('checked'),
          control.getAttribute('checked') !== 'false',
          tag,
        );
      }
    }
  }

  for (const selector of ['input[value]', 'textarea', 'option[selected]']) {
    const fields = output.querySelectorAll(selector);
    for (const [index, control] of authored.querySelectorAll(selector).entries()) {
      const field = fields[index];
      assert.ok(field, selector);
      assert.equal(field.getAttribute('value'), control.getAttribute('value'), selector);
      assert.equal(field.textContent, control.textContent, selector);
    }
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
      assertFieldDefaults(authored, output);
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
