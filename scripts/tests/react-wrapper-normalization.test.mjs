import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

import { normalizeReactWrapper } from '../../packages/elements/scripts/normalize-react-wrappers.mjs';

test('React wrapper event type imports resolve through the generated component declarations', () => {
  const input = [
    "import type { Components } from '@kimen/elements/components';",
    'import type { KiExampleCustomEvent,',
    "  ExampleDetail } from '@kimen/elements';",
    "import { defineCustomElement } from '@kimen/elements/components/ki-example.js';",
  ].join('\n');

  assert.equal(
    normalizeReactWrapper(input, 'ki-example.ts'),
    input.replace("from '@kimen/elements';", "from '@kimen/elements/components';"),
  );
});

test('React wrapper generation rejects runtime imports from the frozen root', () => {
  assert.throws(
    () => normalizeReactWrapper('import { KiExample } from "@kimen/elements";', 'ki-example.ts'),
    /ki-example.ts.*runtime import/u,
  );
});

test('React wrapper generation points value and type imports at the local runtime', () => {
  const input = [
    "import React from 'react';",
    "import { createComponent } from '@stencil/react-output-target/runtime';",
    'import type { StencilReactComponent, EventName } from "@stencil/react-output-target/runtime";',
    'export const KiExample = /*@__PURE__*/ createComponent({',
    "    tagName: 'ki-example',",
    '    // @ts-ignore - ignore potential React type mismatches between the Stencil Output Target and your project.',
    '    react: React,',
    '    events: {},',
    '});',
  ].join('\n');

  const normalized = normalizeReactWrapper(input, 'ki-example.ts');
  assert.equal(
    normalized,
    [
      "import { createComponent } from './runtime.js';",
      'import type { StencilReactComponent, EventName } from "./runtime.js";',
      'export const KiExample = /*@__PURE__*/ createComponent({',
      "    tagName: 'ki-example',",
      '    events: {},',
      '});',
    ].join('\n'),
  );
  assert.equal(normalizeReactWrapper(normalized, 'ki-example.ts'), normalized);
});

const runtimePath = new URL('../../packages/react/src/runtime.ts', import.meta.url);
const runtime = ts.transpileModule(readFileSync(runtimePath, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const wrapperRequire = createRequire(runtimePath);

const { components } = JSON.parse(
  readFileSync(new URL('../../packages/elements/generated/docs.json', import.meta.url), 'utf8'),
);

for (const { tag, prop, supplied, live } of [
  { tag: 'ki-split-panel', prop: 'position', supplied: 40, live: 65 },
  { tag: 'ki-input', prop: 'value', supplied: 'approved', live: 'rejected' },
  { tag: 'ki-dialog', prop: 'open', supplied: true, live: false },
  { tag: 'ki-select', prop: 'value', supplied: 'shared', live: 'shared' },
]) {
  const mutableProps = components
    .find(({ tag: name }) => name === tag)
    .props.filter(({ mutable }) => mutable)
    .map(({ name }) => name)
    .sort();
  const source = `const wrapper = createComponent({
    tagName: '${tag}',
});`;
  const generated = normalizeReactWrapper(source, `${tag}.ts`, mutableProps);
  const config = runInNewContext(`${generated}\nwrapper;`, {
    createComponent: (options) => options,
  });
  const exports = {};
  runInNewContext(runtime, { exports, require: wrapperRequire });
  const previous = { [prop]: supplied };
  const host = { [prop]: live };
  for (const [mode, next, expected] of [
    ['controlled', previous, !Object.is(supplied, live)],
    ['omitted', {}, false],
    ['undefined', { [prop]: undefined }, false],
  ]) {
    test(`React wrapper generation handles ${mode} ${tag} ${prop}`, () => {
      assert.equal(
        exports.shouldCommitProperty(previous, next, host, prop, config.mutableProps),
        expected,
      );
      assert.deepEqual(Array.from(config.mutableProps), mutableProps);
      assert.equal(normalizeReactWrapper(generated, `${tag}.ts`, mutableProps), generated);
    });
  }
}
