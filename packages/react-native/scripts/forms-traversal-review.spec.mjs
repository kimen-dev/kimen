import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('documents platform traversal and the native checkbox and switch callback timing', () => {
  const read = (file) => readFileSync(new URL(`../../../specs/${file}`, import.meta.url), 'utf8');
  const recipe = read('277-react-native-foundation/plan.md').match(/^14\. .+$/mu)?.[0];
  const matrices = read('280-react-native-forms/spec.md').split(/^### /mu);
  const s1 = ['ki-checkbox', 'ki-switch'].map(
    (tag) =>
      matrices.find((section) => section.startsWith(`${tag}\n`))?.match(/^\| S1 \|.+$/mu)?.[0],
  );
  expect({ recipe, s1 }).toEqual({
    recipe: expect.stringContaining('JavaScript arrow-key handling is out of scope for native'),
    s1: [0, 1].map(() => expect.stringMatching(/^\| S1 \| Applies \|.*onInput.*then onChange/u)),
  });
  expect(recipe).not.toContain('enables key events by default');
});
