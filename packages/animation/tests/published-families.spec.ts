// @spec:275-animation-agent-tools
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import type { SceneDescriptor } from '../src/contracts/scene-definition.js';

const directory = new URL('../src/scenes/', import.meta.url);

async function publishedDescriptors(): Promise<SceneDescriptor[]> {
  const sources = readdirSync(directory).filter(
    (file) => file.endsWith('.ts') && file !== 'custom.ts',
  );
  return Promise.all(
    sources.map(async (file) => {
      const id = file.slice(0, -3);
      const { definition } = (await import(`../src/scenes/${id}.ts`)) as {
        definition: { descriptor: SceneDescriptor };
      };
      return definition.descriptor;
    }),
  );
}

const docs = new URL('../../../site/docs/src/content/docs/animation/', import.meta.url);

it('S16 assigns every published scene to its documented family', async () => {
  const index = readFileSync(new URL('index.md', docs), 'utf8');
  const families = [...index.matchAll(/^- \[.+\]\(\/docs\/animation\/([a-z-]+)\/\)$/gmu)].map(
    ([, slug = '']) => slug,
  );
  expect(families).toHaveLength(8);
  const documented = families.flatMap((family) => {
    const page = readFileSync(new URL(`${family}.md`, docs), 'utf8');
    return [...page.matchAll(/\(\/docs\/components\/scene-([a-z-]+)\/\)/gu)].map(([, id = '']) => ({
      id,
      family,
    }));
  });
  const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  const descriptors = await publishedDescriptors();
  expect(descriptors.map(({ id, family }) => ({ id, family })).sort(byId)).toEqual(
    documented.sort(byId),
  );
});
