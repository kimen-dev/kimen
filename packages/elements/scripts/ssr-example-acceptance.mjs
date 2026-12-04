// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import {
  containsOpeningTag,
  documentedExamples,
  exampleFixtures,
} from './ssr-example-fixtures.mjs';

// Load the generated inventory at test runtime. The catalog build depends on Elements.
const catalogSource = new URL('../../catalog/src/generated/catalog-structure.ts', import.meta.url);
const { catalogStructure } = await import(catalogSource.href);
const inventory = JSON.parse(readFileSync(new URL('../generated/docs.json', import.meta.url)));
const options = {
  serializeShadowRoot: 'declarative-shadow-dom',
  removeUnusedStyles: false,
  timeout: 2_000,
};
const seen = new Set();
const failures = [];
let fetchAttempts = 0;
globalThis.fetch = () => {
  fetchAttempts += 1;
  throw new Error('Documented examples must not fetch during server rendering');
};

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

function optionName(host, value) {
  const match = Array.from(host.querySelectorAll('ki-option')).find(
    (option) => option.getAttribute('value') === value,
  );
  return match?.textContent?.trim() || value;
}

function assertComponentChoices(authored, output) {
  const tags = [
    'ki-select',
    'ki-combobox',
    'ki-radio-group',
    'ki-segmented-control',
    'ki-number-input',
    'ki-slider',
    'ki-date-picker',
    'ki-time-input',
  ];
  for (const tag of tags) {
    const rendered = output.querySelectorAll(tag);
    for (const [index, control] of authored.querySelectorAll(tag).entries()) {
      const value = control.getAttribute('value');
      if (!value) continue;
      const host = rendered[index];
      const shadow = host?.querySelector('template')?.content;
      assert.ok(shadow, tag);
      if (tag === 'ki-select') {
        assert.equal(
          shadow.querySelector('[part="value"]')?.textContent?.trim(),
          optionName(control, value),
          tag,
        );
      } else if (tag === 'ki-combobox' && control.hasAttribute('multiple')) {
        const labels = Array.from(shadow.querySelectorAll('[part="tag"]'), (part) =>
          part.textContent.trim(),
        );
        assert.deepEqual(
          labels,
          JSON.parse(value).map((item) => optionName(control, item)),
          tag,
        );
      } else if (tag === 'ki-combobox') {
        assert.equal(
          shadow.querySelector('input')?.getAttribute('value'),
          optionName(control, value),
          tag,
        );
      } else if (tag === 'ki-slider') {
        const values = Array.from(shadow.querySelectorAll('[aria-valuenow]'), (thumb) =>
          Number(thumb.getAttribute('aria-valuenow') ?? NaN),
        );
        assert.deepEqual(values, value.split(',').map(Number), tag);
      } else if (tag === 'ki-number-input') {
        const editor = shadow.querySelector('input[aria-valuenow]');
        assert.equal(Number(editor?.getAttribute('aria-valuenow') ?? NaN), Number(value), tag);
        assert.ok(editor?.getAttribute('value')?.trim(), tag);
      } else if (tag === 'ki-date-picker' || tag === 'ki-time-input') {
        assert.ok(shadow.querySelector('input')?.getAttribute('value')?.trim(), tag);
      } else {
        const childTag = tag === 'ki-radio-group' ? 'ki-radio' : 'ki-segment';
        const selected = Array.from(host.querySelectorAll(childTag)).find((child) =>
          child
            .querySelector('template')
            ?.content.querySelector('[checked], [aria-checked="true"]'),
        );
        assert.equal(selected?.getAttribute('value'), value, tag);
      }
    }
  }
}

const openSurfaces = {
  'ki-details': 'details[open]',
  'ki-reasoning': 'details[open]',
  'ki-sources': 'details[open]',
  'ki-drawer': '[data-ssr-fallback]',
  'ki-dialog': '[data-ssr-fallback]',
  'ki-notification-center': '[part="panel"]:not([popover])',
  'ki-user-menu': '[part="panel"]:not([popover])',
  'ki-menu': '[part="popup"]:not([popover])',
  'ki-popover': '[part="surface"]:not([popover])',
  'ki-tour': '[part="panel"]:not([popover])',
  'ki-command-palette': 'ki-dialog[open]',
};

function assertOpenStates(authored, output) {
  const selector = '[open]:not([open="false"])';
  const after = output.querySelectorAll(selector);
  for (const [index, control] of authored.querySelectorAll(selector).entries()) {
    const tag = control.localName;
    const host = after[index];
    assert.equal(host?.localName, tag, `${tag} must keep the authored open state`);
    if (tag === 'details' || tag === 'dialog') continue;
    const part = openSurfaces[tag];
    assert.ok(part, `Documented open ${tag} needs a first-paint assertion`);
    const shadow = host.querySelector('template')?.content;
    const surface = shadow?.querySelector(part);
    assert.ok(
      surface && !surface.hasAttribute('hidden'),
      `${tag} must expose its initial open surface`,
    );
    assert.notEqual(surface.getAttribute('aria-modal'), 'true', tag);
    if (tag === 'ki-sources')
      assert.ok(surface.querySelector('ol li'), 'Sources must show a citation');
    if (tag === 'ki-command-palette') {
      assert.ok(
        surface.querySelector('template')?.content.querySelector('[data-ssr-fallback]'),
        tag,
      );
    }
    if (tag === 'ki-tour') {
      const firstStep = control.querySelector('ki-tour-step');
      assert.equal(
        surface.querySelector('h2')?.textContent?.trim(),
        firstStep?.getAttribute('heading'),
      );
      assert.ok(surface.textContent.includes(firstStep.textContent.trim()), tag);
    }
  }
}

for (const { name, markup } of exampleFixtures) {
  const authored = createFragment(markup);
  const tags = new Set(Array.from(authored.querySelectorAll('*'), (node) => node.localName));
  for (const tag of tags) seen.add(tag);
  for (const fullDocument of [true, false]) {
    const input = fullDocument ? documentHtml(markup) : markup;
    try {
      const before = fetchAttempts;
      const result = await renderToString(input, { ...options, fullDocument });
      assert.equal(fetchAttempts, before, 'SSR attempted to fetch');
      assert.deepEqual(result.diagnostics, []);
      const output = createFragment(result.html);
      assertAuthoredErrors(authored, output);
      assertFieldDefaults(authored, output);
      assertComponentChoices(authored, output);
      assertOpenStates(authored, output);
      for (const tag of tags) {
        if (tag.startsWith('ki-') || name === 'catalog native HTML') {
          assert.ok(
            containsOpeningTag(result.html, tag),
            `${tag} is absent from the returned HTML`,
          );
        }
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
if (failures.length) throw new Error(failures.join('\n'));
console.log(
  `${String(documentedExamples.length)} documented HTML examples and ${String(exampleFixtures.length * 2)} clean renders across both delivery modes (${String(required.length)} required tags)`,
);
