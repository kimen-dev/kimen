// @spec:264-kimen-animation-foundation
import { expect, it } from 'vitest';

import { sceneParts } from '../src/contracts/scene-definition.js';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { causalChain, keyPhrase } from './fixtures/descriptors.js';

it('S12 returns independent relative issues for lengths, enums and unknown fields', () => {
  const result = validateScene(causalChain, {
    type: 'causal-chain',
    data: { causes: ['One', 'Two'], links: ['maybe', 'negative'], loop: 'maybe', color: 'red' },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.color'],
    ['enum', 'data.links[0]'],
    ['enum', 'data.loop'],
    ['link-count', 'data.links'],
    ['caption-count', 'say'],
  ]);
  expect(sceneParts(causalChain)).toEqual([
    'cause-0',
    'cause-1',
    'cause-2',
    'cause-3',
    'link-0',
    'link-1',
    'link-2',
  ]);
});

it('bounds a word index with locale-aware segmentation and describes the runtime rule', () => {
  const source = {
    type: 'key-phrase',
    data: { phrase: 'Hola, mundo', keyword: 2 },
    say: ['One', 'Two'],
  };
  expect(validateScene(keyPhrase, source, 'es').issues).toEqual([
    { code: 'keyword-index', path: 'data.keyword', message: 'select a word in the phrase' },
  ]);
  expect(
    validateScene(keyPhrase, { ...source, data: { ...source.data, keyword: 1 } }, 'es').issues,
  ).toEqual([]);
  expect(JSON.stringify(sceneSchema(keyPhrase))).toContain('keyword-index');
});

it('rejects getters without consulting them', () => {
  const data = Object.defineProperty({}, 'phrase', {
    enumerable: true,
    get() {
      throw new Error('getter called');
    },
  });
  expect(validateScene(keyPhrase, { type: 'key-phrase', data, say: [] }).issues).toMatchObject([
    { code: 'unsafe-data', path: 'data.phrase' },
  ]);
});

it('emits exact schema constraints for the selected schedule and every list relation', () => {
  const generated = sceneSchema(causalChain);
  expect(generated.allOf).toContainEqual({
    oneOf: [2, 3, 4].map((count) => ({
      properties: {
        data: {
          properties: {
            causes: { minItems: count, maxItems: count },
            links: { minItems: count - 1, maxItems: count - 1 },
          },
        },
      },
    })),
  });
  expect(generated.properties.data.properties['loop']).toEqual({
    type: 'string',
    enum: ['open', 'reinforcing', 'balancing'],
  });
});
