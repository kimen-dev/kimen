// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createFragment } from '@stencil/core/mock-doc';
import {
  containsOpeningTag,
  documentedExamples,
  exampleFixtures,
} from './ssr-example-fixtures.mjs';
import { flattenedTree, treeDifference } from './ssr-composed-tree.mjs';
import { nativeFormValidity, receivingFormValidity } from './ssr-form-validity.mjs';
import { observeSsrBatch } from './ssr-observed-render.mjs';
import {
  checkFirstPaint,
  composeExample,
  firstPaintVisible,
  stateExamples,
} from './ssr-example-states.mjs';

export { SSR_MATRIX_TIMEOUT } from './ssr-example-fixtures.mjs';

// Load the generated inventory at test runtime. The catalog build depends on Elements.
const catalogSource = new URL('../../catalog/src/generated/catalog-structure.ts', import.meta.url);
const { catalogStructure } = await import(catalogSource.href);
const { Window } = await import(createRequire(import.meta.resolve('vitest')).resolve('happy-dom'));
const inventory = JSON.parse(readFileSync(new URL('../generated/docs.json', import.meta.url)));
const shadowTags = new Set(
  inventory.components
    .filter(({ encapsulation }) => encapsulation === 'shadow')
    .map(({ tag }) => tag),
);
const options = {
  removeUnusedStyles: false,
  timeout: 2_000,
};
const mixed = {
  default: 'declarative-shadow-dom',
  scoped: inventory.components.map(({ tag }) => tag).filter((_, index) => index % 2 === 0),
};
const modes = [
  ['dsd', 'declarative-shadow-dom'],
  ['scoped', 'scoped'],
  ['mixed', mixed],
];
const annotationModes = [
  ['annotated', {}],
  ['unannotated', { clientHydrateAnnotations: false }],
  ['static', { staticComponents: inventory.components.map(({ tag }) => tag) }],
];
function documentHtml(markup) {
  return /^\s*(?:<!doctype\b|<html\b)/iu.test(markup)
    ? markup
    : `<!doctype html><html lang="en"><head><title>Example</title></head><body>${markup}</body></html>`;
}

function isAuthored(node) {
  return node.hasAttribute('data-ssr-source');
}

function shadowTemplate(host) {
  return host.children.find((child) => child.hasAttribute('shadowrootmode'));
}

function renderedParts(host, selector) {
  if (!host) return [];
  const template = shadowTemplate(host);
  if (template) return Array.from(template.content.querySelectorAll(selector));
  return Array.from(host.querySelectorAll(selector)).filter((node) =>
    node.classList.contains(`sc-${host.localName}`),
  );
}
const renderedPart = (host, selector) => renderedParts(host, selector)[0];

function assertAuthoredErrors(authored, output) {
  for (const [index, control] of authored.querySelectorAll('[custom-error]').entries()) {
    const expected = control.getAttribute('custom-error')?.trim();
    if (
      !expected ||
      (control.hasAttribute('disabled') && control.getAttribute('disabled') !== 'false')
    )
      continue;
    const host = output.querySelectorAll('[custom-error]')[index];
    const field = renderedPart(host, '[aria-invalid="true"]');
    const message = renderedPart(host, '[part="error"]:not([hidden])');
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
  'ki-prompt-input': 'textarea',
  'ki-code-input': 'input',
  'ki-switch': 'input',
  'ki-checkbox': 'input',
};

function assertFieldDefaults(authored, output) {
  for (const [tag, selector] of Object.entries(nativeValueFields)) {
    const hosts = output.querySelectorAll(tag);
    for (const [index, control] of authored.querySelectorAll(tag).entries()) {
      if (!control.hasAttribute('value') && !control.hasAttribute('checked')) continue;
      const field = renderedPart(hosts[index], selector);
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
    const fields = Array.from(output.querySelectorAll(selector)).filter(isAuthored);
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
      assert.ok(host, tag);
      if (tag === 'ki-select') {
        assert.equal(
          renderedPart(host, 'select > option[selected]')?.textContent?.trim(),
          optionName(control, value),
          tag,
        );
      } else if (tag === 'ki-combobox' && control.hasAttribute('multiple')) {
        const labels = renderedParts(host, '[part="tag"]').map((part) => part.textContent.trim());
        assert.deepEqual(
          labels,
          JSON.parse(value).map((item) => optionName(control, item)),
          tag,
        );
      } else if (tag === 'ki-combobox') {
        assert.equal(
          renderedPart(host, 'input')?.getAttribute('value'),
          optionName(control, value),
          tag,
        );
      } else if (tag === 'ki-slider') {
        const values = renderedParts(host, '[aria-valuenow]').map((thumb) =>
          Number(thumb.getAttribute('aria-valuenow') ?? NaN),
        );
        assert.deepEqual(values, value.split(',').map(Number), tag);
      } else if (tag === 'ki-number-input') {
        const editor = renderedPart(host, 'input[aria-valuenow]');
        assert.equal(Number(editor?.getAttribute('aria-valuenow') ?? NaN), Number(value), tag);
        assert.ok(editor?.getAttribute('value')?.trim(), tag);
      } else if (tag === 'ki-date-picker' || tag === 'ki-time-input') {
        assert.ok(renderedPart(host, 'input')?.getAttribute('value')?.trim(), tag);
      } else {
        const childTag = tag === 'ki-radio-group' ? 'ki-radio' : 'ki-segment';
        const selected = Array.from(host.querySelectorAll(childTag)).find((child) =>
          renderedPart(child, '[checked], [aria-checked="true"]'),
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
  'ki-lightbox': 'ki-dialog[open]',
  'ki-show-more': '[part="content"]:not(.clamped)',
  'ki-tool-call': 'details[open]',
  'ki-search': '[part="view"]:not([popover])',
  'ki-fab-menu': '[part="menu"]',
};

function assertOpenStates(authored, output) {
  const selector = '[open]:not([open="false"])';
  const after = Array.from(output.querySelectorAll(selector)).filter(isAuthored);
  for (const [index, control] of authored.querySelectorAll(selector).entries()) {
    const tag = control.localName;
    const host = after[index];
    assert.equal(host?.localName, tag, `${tag} must keep the authored open state`);
    if (tag === 'details' || tag === 'dialog') continue;
    const part = openSurfaces[tag];
    assert.ok(part, `Documented open ${tag} needs a first-paint assertion`);
    const surface = renderedPart(host, part);
    assert.ok(
      firstPaintVisible(surface) && firstPaintVisible(host),
      `${tag} must expose its initial open surface`,
    );
    assert.notEqual(surface.getAttribute('aria-modal'), 'true', tag);
    if (tag === 'ki-sources')
      assert.ok(surface.querySelector('ol li'), 'Sources must show a citation');
    if (tag === 'ki-command-palette' || tag === 'ki-lightbox') {
      assert.ok(renderedPart(surface, '[data-ssr-fallback]'), tag);
    }
    if (tag === 'ki-tour') {
      const steps = control.querySelectorAll('ki-tour-step');
      const firstStep = steps[Number(control.getAttribute('current') ?? 0)] ?? steps[0];
      assert.equal(
        surface.querySelector('h2')?.textContent?.trim(),
        firstStep?.getAttribute('heading'),
      );
      assert.ok(surface.textContent.includes(firstStep.textContent.trim()), tag);
    }
  }
  for (const toast of output.querySelectorAll('ki-toast:not([queued], [dismissed])')) {
    const toaster = toast.closest('ki-toaster');
    if (toaster)
      assert.ok(
        firstPaintVisible(renderedPart(toaster, '[part="stack"]')),
        'An active toast needs a visible stack',
      );
  }
}

function renderCases(markup) {
  return modes.flatMap(([mode, serializeShadowRoot]) =>
    [true, false].flatMap((fullDocument) => {
      const input = composeExample(fullDocument ? documentHtml(markup) : markup, fullDocument);
      return annotationModes.map(([annotations, annotationOptions]) => ({
        mode,
        fullDocument,
        annotations,
        input,
        renderOptions: { ...options, ...annotationOptions, fullDocument, serializeShadowRoot },
      }));
    }),
  );
}

export async function assertSsrMatrix(renderBatch) {
  let formWindow;
  const seen = new Set();
  const failures = [];
  const stateFixtures = [...stateExamples(documentedExamples, inventory.components)];
  const fixtures = [...exampleFixtures, ...stateFixtures];
  let nativeFormsChecked = 0;
  let receivingFormsChecked = 0;
  let renders = 0;
  try {
    for (const { name, markup } of fixtures) {
      // Form checks repeatedly attach parsed fragments. Close their document
      // at each example so the DOM emulator can release detached trees.
      await formWindow?.happyDOM.close();
      formWindow = new Window({
        settings: { disableCSSFileLoading: true, disableJavaScriptEvaluation: true },
      });
      const authored = createFragment(markup);
      const tags = new Set(Array.from(authored.querySelectorAll('*'), (node) => node.localName));
      for (const tag of tags) seen.add(tag);
      const dsdTrees = new Map();
      const cases = renderCases(markup);
      let receiverBaseline;
      const responses = await renderBatch(
        cases.map(({ input, renderOptions }) => ({ input, options: renderOptions })),
      );
      assert.equal(responses.length, cases.length, name + ' render response count');
      for (const [index, response] of responses.entries()) {
        const { mode, fullDocument, annotations, input } = cases[index];
        const { result, errors, browserCalls, fetchAttempts } = response;
        renders += 1;
        try {
          if (errors?.length) throw new Error([...new Set(errors)].join(' | '));
          assert.equal(fetchAttempts, 0, 'SSR attempted to fetch');
          assert.deepEqual(result.diagnostics, []);
          const output = createFragment(result.html);
          const both = createFragment(input);
          const violations = await checkFirstPaint(output, both);
          if (tags.has('form')) {
            try {
              const document = formWindow.document;
              const expected = nativeFormValidity(document, input);
              const received = nativeFormValidity(document, result.html);
              assert.deepEqual(received, expected, 'Native form validity changed at first paint');
              nativeFormsChecked += received.length;
            } catch (error) {
              violations.push(error.message);
            }
          }
          if (!fullDocument) {
            const document = formWindow.document;
            receiverBaseline ??= receivingFormValidity(document, input);
            const received = receivingFormValidity(document, result.html);
            assert.deepEqual(received, receiverBaseline, 'A fragment changed its receiving form');
            receivingFormsChecked += 1;
          }
          const tree = flattenedTree(output);
          const representation = `${fullDocument}:${annotations}`;
          if (mode === 'dsd') {
            dsdTrees.set(representation, tree);
          } else {
            const dsd = dsdTrees.get(representation);
            const difference = dsd ? treeDifference(dsd, tree) : 'no DSD reference';
            if (difference) violations.push(`composed tree ${difference}`);
          }
          for (const name of browserCalls) violations.push(`browser API ${name} ran during SSR`);
          for (const check of [
            assertAuthoredErrors,
            assertFieldDefaults,
            assertComponentChoices,
            assertOpenStates,
          ]) {
            try {
              check(both, output);
            } catch (error) {
              violations.push(error.message);
            }
          }
          if (violations.length) throw new Error(violations.join(' | '));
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
              const host = output.querySelector(tag);
              assert.ok(host, `${tag} is absent from the returned HTML`);
              if (shadowTags.has(tag)) {
                const scoped =
                  mode === 'scoped' || (mode === 'mixed' && mixed.scoped.includes(tag));
                assert.equal(
                  Boolean(shadowTemplate(host)),
                  !scoped,
                  `${tag} must use the requested shadow representation`,
                );
              }
            }
          }
        } catch (error) {
          failures.push(
            `${name} [${[...tags].filter((tag) => tag.startsWith('ki-')).join(', ')}] (${mode} ${fullDocument ? 'document' : 'fragment'}, ${annotations}): ${error.message}`,
          );
        }
      }
    }
  } finally {
    await formWindow?.happyDOM.close();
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
  return `${String(documentedExamples.length)} documented HTML examples and ${String(stateFixtures.length)} metadata state variants, ${String(renders)} clean DSD, scoped and mixed document and fragment renders (${String(required.length)} required tags, ${String(nativeFormsChecked)} native forms, ${String(receivingFormsChecked)} receiving forms)`;
}

if (import.meta.main) {
  const { renderToString } = await import('../dist/hydrate/index.mjs');
  console.log(await assertSsrMatrix((requests) => observeSsrBatch(renderToString, requests)));
}
