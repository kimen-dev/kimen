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

for (const { scenario, tag, prop, previous, next, live, formValue, write } of [
  {
    scenario: 'rejects a user edit to a controlled input',
    tag: 'ki-input',
    prop: 'value',
    previous: 'approved',
    next: 'approved',
    live: 'rejected',
    formValue: 'value',
    write: true,
  },
  {
    scenario: 'keeps the selected duplicate when the value already matches',
    tag: 'ki-select',
    prop: 'value',
    previous: 'shared',
    next: 'shared',
    live: 'shared',
    formValue: 'value',
    write: false,
  },
  {
    scenario: 'keeps an unchanged open prop dismissed',
    tag: 'ki-dialog',
    prop: 'open',
    previous: true,
    next: true,
    live: false,
    write: false,
  },
  {
    scenario: 'writes an open prop change',
    tag: 'ki-dialog',
    prop: 'open',
    previous: false,
    next: true,
    live: false,
    write: true,
  },
  {
    scenario: 'restores another property marked as a form value',
    tag: 'ki-example',
    prop: 'selection',
    previous: 'one',
    next: 'one',
    live: 'two',
    formValue: 'selection',
    write: true,
  },
]) {
  test(`React wrapper generation ${scenario}`, () => {
    const source = `const wrapper = createComponent({
    tagName: '${tag}',
});`;
    const generated = normalizeReactWrapper(source, `${tag}.ts`, formValue);
    const config = runInNewContext(
      `${generated}
wrapper;`,
      {
        createComponent: (options) => options,
      },
    );
    const exports = {};
    runInNewContext(runtime, { exports, require: wrapperRequire });
    assert.equal(
      exports.shouldCommitProperty(
        { [prop]: previous },
        { [prop]: next },
        { [prop]: live },
        prop,
        config.formValueProp,
      ),
      write,
    );
    assert.equal(config.formValueProp, formValue);
    assert.equal(normalizeReactWrapper(generated, `${tag}.ts`, formValue), generated);
  });
}
