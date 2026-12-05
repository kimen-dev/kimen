import assert from 'node:assert/strict';
import test from 'node:test';

import * as wrappers from '../../packages/elements/scripts/normalize-react-wrappers.mjs';

const { normalizeReactWrapper } = wrappers;

test('React wrapper generation rejects unaudited mutable configuration', () => {
  const input = "createComponent({\n    tagName: 'ki-example',\n    events: {},\n});";
  assert.throws(
    () =>
      normalizeReactWrapper(input, 'ki-example.ts', [
        { name: 'disabled', attr: 'disabled', mutable: true, default: 'false' },
      ]),
    /controlled-prop audit differs for ki-example: disabled/u,
  );
});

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

test('React presentation arguments use reflected CEM attribute names and stay opt-in', () => {
  const member = (name, attribute, reflects = true) => ({ name, attribute, reflects });
  const manifest = {
    modules: [
      {
        declarations: [
          {
            tagName: 'ki-avatar',
            members: [member('size', 'avatar-size'), member('initials', 'initials')],
          },
          {
            tagName: 'ki-card',
            members: [member('variant', 'variant')],
          },
          {
            tagName: 'ki-empty-state',
            members: [member('size', 'size'), member('surface', 'surface')],
          },
        ],
      },
    ],
  };
  const attributes = wrappers.initialPresentationByTag(manifest);
  assert.deepEqual(attributes.get('ki-avatar'), { size: 'avatar-size' });
  const input = '    defineCustomElement: defineKiAvatar,\n';
  const render = (source) =>
    normalizeReactWrapper(source, 'ki-avatar.ts', [], attributes.get('ki-avatar'));
  const output = render(input);
  assert.equal(output, '    initialAttributes: {"size":"avatar-size"},\n' + input);
  assert.equal(render(output), output);

  manifest.modules[0].declarations[0].members[0].reflects = false;
  assert.throws(() => wrappers.initialPresentationByTag(manifest), /ki-avatar.*size.*reflect/u);
});
