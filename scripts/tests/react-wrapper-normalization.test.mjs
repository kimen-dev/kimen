import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

import {
  initialPresentationByTag,
  normalizeReactWrapper,
  reactPropResets,
} from '../../packages/elements/scripts/normalize-react-wrappers.mjs';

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

const { components } = JSON.parse(
  readFileSync(new URL('../../packages/elements/generated/docs.json', import.meta.url), 'utf8'),
);

function mountWrapper(config, prop, initial) {
  const effects = [];
  const refs = [];
  let refIndex = 0;
  let live = initial;
  const writes = [];
  const attributesRemoved = [];
  const prototype = {};
  Object.defineProperty(prototype, prop, {
    get: () => live,
    set: (value) => {
      live = value;
      writes.push(value);
    },
  });
  const host = Object.assign(Object.create(prototype), {
    removeAttribute: (attribute) => attributesRemoved.push(attribute),
  });
  const schedule = (effect) => effects.push(effect);
  const React = {
    createElement: (_tag, { ref }) => ref(host),
    forwardRef: (render) => render,
    useCallback: (callback) => callback,
    useEffect: () => undefined,
    useLayoutEffect: schedule,
    useRef: (initialValue) => {
      const index = refIndex++;
      return (refs[index] ??= { current: initialValue });
    },
  };
  const exports = {};
  runInNewContext(runtime, {
    exports,
    require: () => React,
    HTMLElement: { prototype: {} },
    window: {},
  });
  const render = exports.createComponent({
    ...config,
    elementClass: { prototype },
    events: {},
    defineCustomElement: () => undefined,
  });
  const commit = (props) => {
    refIndex = 0;
    render(props);
    while (effects.length) effects.shift()();
  };
  return {
    commit,
    host,
    writes,
    attributesRemoved,
    edit: (value) => {
      live = value;
    },
  };
}

for (const { tag, prop, supplied, live, reset } of [
  { tag: 'ki-split-panel', prop: 'position', supplied: 40, live: 65 },
  { tag: 'ki-input', prop: 'value', supplied: 'approved', live: 'rejected' },
  { tag: 'ki-dialog', prop: 'open', supplied: true, live: false },
  { tag: 'ki-select', prop: 'value', supplied: 'shared', live: 'shared' },
  { tag: 'ki-dialog', prop: 'closeOnBackdrop', supplied: true, live: true, reset: false },
  { tag: 'ki-dialog', prop: 'fullscreen', supplied: 'always', live: 'always', reset: 'never' },
  { tag: 'ki-dialog', prop: 'confirmLabel', supplied: 'Save', live: 'Save', reset: null },
]) {
  const props = components.find(({ tag: name }) => name === tag).props;
  const mutableProps = props
    .filter(({ mutable }) => mutable)
    .map(({ name }) => name)
    .sort();
  const [defaults, attributes] = reactPropResets(props, new Set(mutableProps));
  const source = `const wrapper = createComponent({
    tagName: '${tag}',
});`;
  const generated = normalizeReactWrapper(source, `${tag}.ts`, mutableProps, defaults, attributes);
  const config = runInNewContext(`${generated}\nwrapper;`, {
    createComponent: (options) => options,
  });
  const previous = { [prop]: supplied };
  for (const [mode, next, expectedWrites] of [
    ['unchanged', previous, Object.is(supplied, live) ? [] : [supplied]],
    ['omitted', {}, reset === undefined ? [] : [reset]],
    ['undefined', { [prop]: undefined }, reset === undefined ? [] : [reset]],
  ]) {
    test(`React wrapper generation handles ${mode} ${tag} ${prop}`, () => {
      const wrapper = mountWrapper(config, prop);
      wrapper.commit(previous);
      wrapper.edit(live);
      wrapper.writes.length = 0;
      wrapper.commit(next);
      assert.deepEqual(wrapper.writes, expectedWrites);
      assert.equal(wrapper.host[prop], expectedWrites.length ? expectedWrites[0] : live);
      assert.deepEqual(Array.from(config.mutableProps ?? []), mutableProps);
      assert.equal(
        normalizeReactWrapper(generated, `${tag}.ts`, mutableProps, defaults, attributes),
        generated,
      );
      if (mode !== 'unchanged') {
        assert.deepEqual(
          wrapper.attributesRemoved.filter((attribute) => attribute !== 'defer-hydration'),
          reset === null ? ['confirm-label'] : [],
        );
        wrapper.edit(supplied);
        wrapper.writes.length = 0;
        wrapper.commit(next);
        assert.equal(wrapper.host[prop], supplied);
        assert.deepEqual(wrapper.writes, []);
        assert.ok(!wrapper.attributesRemoved.includes(prop));
      }
    });
  }
}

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
  const attributes = initialPresentationByTag(manifest);
  assert.deepEqual(attributes.get('ki-avatar'), { size: 'avatar-size' });
  const input = 'createComponent({ tagName: "ki-avatar", defineCustomElement: defineKiAvatar });';
  const render = (source) =>
    normalizeReactWrapper(source, 'ki-avatar.ts', [], {}, {}, attributes.get('ki-avatar'));
  const output = render(input);
  assert.match(output, /initialAttributes: \{"size":"avatar-size"\}/u);
  assert.equal(render(output), output);

  manifest.modules[0].declarations[0].members[0].reflects = false;
  assert.throws(() => initialPresentationByTag(manifest), /ki-avatar.*size.*reflect/u);
});
