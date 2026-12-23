// Regression of the 0.15 review: 60-character texts, the maximum, stay legible.
import { expect, it } from 'vitest';

import analogyExample from '../browser-tests/fixtures/references/analogy/three-pairs/spec.json';
import { example as codeExample } from '../src/components/ki-scene-code-morph/gallery.js';
import { definition as analogy } from '../src/scenes/analogy.js';
import { definition as codeMorph } from '../src/scenes/code-morph.js';
import { definition as ladder } from '../src/scenes/ladder.js';
import { paintScene } from './stage-fixture.js';

const long = (start: string) => `${start} ${'abcdefghij '.repeat(6)}`.slice(0, 60);

function sizes(node: { localName: string; getAttribute: (name: string) => string | undefined }) {
  return node.localName === 'text' ? Number(node.getAttribute('font-size')) : undefined;
}

const scenes = [
  {
    name: 'analogy headings',
    definition: analogy,
    data: { ...analogyExample.data, left: long('left'), right: long('right') },
    parts: { hl: long('left'), hr: long('right') },
  },
  {
    name: 'ladder',
    definition: ladder,
    data: {
      rungs: [long('r0'), long('r1'), long('r2')],
      case: long('case'),
      rule: long('rule'),
      exception: long('exception'),
    },
    parts: { rt0: long('r0'), onet: long('case'), pt: long('rule'), co: long('exception') },
  },
  {
    name: 'code-morph with the sample counts',
    definition: codeMorph,
    data: {
      ...codeExample.data,
      tokens: ['t0', 't1', 't2', 't3', 't4'].map(long),
      added: ['n0', 'n1', 'n2'].map(long),
    },
    parts: { a: long('t0'), c: long('t2'), n1: long('n0') },
  },
] as const;

it.each(scenes)('keeps $name legible and complete', ({ definition, data, parts }) => {
  const { stage, part, description } = paintScene(definition as typeof analogy, data as never);
  stage.render(stage.duration);
  for (const text of Object.values(parts)) expect(description()).toContain(text);
  for (const [id, text] of Object.entries(parts)) {
    const painted = part(id)
      .descendants()
      .filter((node) => sizes(node) !== undefined);
    expect(painted.map(sizes).every((size) => (size ?? 0) >= 12)).toBe(true);
    expect(painted.map((node) => node.textContent).join(' ')).toContain('…');
    const described = part(id)
      .descendants()
      .find((node) => node.localName === 'title');
    expect(described?.textContent).toBe(text);
  }
});

it('gives code whole lines when three fragments or fewer need them', () => {
  const tokens = [long('const'), long('return')];
  const { stage, part } = paintScene(codeMorph, { ...codeExample.data, tokens, added: tokens });
  stage.render(stage.duration);
  const text = part('a')
    .descendants()
    .find((node) => node.localName === 'text');
  expect(text?.textContent).toBe(tokens[0]);
  expect(Number(text?.getAttribute('font-size'))).toBeGreaterThanOrEqual(12);
});
