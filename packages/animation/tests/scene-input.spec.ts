// @spec:275-animation-agent-tools
import { expect, it, vi } from 'vitest';

import { readSceneInput, validateSceneData } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/process.js';

it('S4 rejects accessor properties during preflight without reading the scene type', () => {
  const type = vi.fn(() => 'process');
  const input = Object.defineProperty({ data: {}, say: [] }, 'type', {
    enumerable: true,
    get: type,
  });
  expect(readSceneInput(input)).toMatchObject({
    ok: false,
    issues: [{ code: 'unsafe-data', path: 'type' }],
  });
  expect(type).not.toHaveBeenCalled();
});

it('S4 keeps field diagnostics after preflighting either JSON form', () => {
  const input = {
    type: 'process',
    data: { items: [{ label: 'Build' }, { label: 4 }] },
    say: ['First.', 'Second.', 'Complete.'],
  };
  for (const spec of [input, JSON.stringify(input)]) {
    const parsed = readSceneInput(spec);
    if (!parsed.ok) throw new Error('Expected plain scene data');
    expect(validateSceneData(definition.descriptor, parsed.value)).toEqual({
      ok: false,
      issues: [{ code: 'type', path: 'data.items[1].label', message: 'must be text' }],
    });
  }
});
