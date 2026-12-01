import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only descriptor parity fixtures.
import { explainerSchema } from '../../animation/src/contracts/explainer-schema.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only descriptor parity fixtures.
import { validateExplainerSpec } from '../../animation/src/contracts/explainer-validation.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only descriptor parity fixtures.
import { sceneSchema } from '../../animation/src/contracts/scene-schema.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only descriptor parity fixtures.
import { validateScene } from '../../animation/src/contracts/scene-validation.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only descriptor parity fixtures.
import { causalChain, keyPhrase } from '../../animation/tests/fixtures/descriptors.js';

it('matches runtime and JSON Schema for closed enums, cross-field lengths and schedule selection', () => {
  const ajv = new Ajv2020({ strict: false });
  const accepts = ajv.compile(sceneSchema(causalChain));
  for (const count of [1, 2, 3, 4, 5]) {
    for (const links of [0, 1, 2, 3, 4]) {
      for (const loop of ['open', 'reinforcing', 'bad']) {
        for (const captions of [1, 2, 3]) {
          const value = {
            type: 'causal-chain',
            data: {
              causes: Array<string>(count).fill('Cause'),
              links: Array<string>(links).fill('positive'),
              loop,
            },
            say: Array<string>(captions).fill('A sentence.'),
          };
          expect(accepts(value)).toBe(validateScene(causalChain, value).ok);
        }
      }
    }
  }
});

it('documents runtime-only word indexing while accepting its schema-level shape', () => {
  const accepts = new Ajv2020({ strict: false }).compile(sceneSchema(keyPhrase));
  const value = {
    type: 'key-phrase',
    data: { phrase: 'Hola, mundo', keyword: 2 },
    say: ['First', 'Second'],
  };
  expect(accepts(value)).toBe(true);
  expect(validateScene(keyPhrase, value, 'es').issues[0]?.code).toBe('keyword-index');
});

it('matches piece validation across scene schemas, frame rates and transitions', () => {
  const descriptors = [causalChain, keyPhrase];
  const accepts = new Ajv2020({ strict: false }).compile(
    explainerSchema(descriptors.map(sceneSchema)),
  );
  const phrase = {
    type: 'key-phrase',
    data: { phrase: 'Ship code', keyword: 1 },
    say: ['First', 'Second'],
  };
  const chain = {
    type: 'causal-chain',
    data: { causes: ['Build', 'Test'], links: ['positive'] },
    say: ['First', 'Second'],
  };
  const piece = {
    title: 'Release',
    frame: { aspect: '16:9', fps: 30 },
    scenes: [phrase, { ...chain, transition: 'fade' }],
  };
  const examples = [
    piece,
    { ...piece, scenes: [phrase, chain] },
    { ...piece, scenes: [phrase, { ...chain, transition: 'zoom' }] },
    { ...piece, scenes: [phrase, { ...chain, say: ['One'] }] },
    { ...piece, scenes: [{ ...phrase, type: 'unknown' }] },
    { ...piece, scenes: [] },
    { ...piece, frame: { ...piece.frame, fps: 29 } },
  ];
  expect(examples.map(accepts)).toEqual([true, true, false, false, false, false, false]);
  expect(examples.map((value) => validateExplainerSpec(descriptors, value).ok)).toEqual(
    examples.map(accepts),
  );
});
