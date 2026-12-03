// @spec:301-catalog-host-options
import type { Catalog } from '@kimen/catalog';
import { animationCatalog } from '@kimen/catalog/animation';
import { expect, it } from 'vitest';
import { catalogPrompt, restrictCatalog } from '../src/prop-aware-prompt.js';

it('S1 preserves Animation guidance bindings and drops them when the scene spec is removed', () => {
  const tag = 'ki-scene-agent-loop';
  const entry = animationCatalog.components[tag];
  const narrow = (...removed: string[]) =>
    restrictCatalog(animationCatalog, {
      [tag]: {
        ...entry,
        props: Object.fromEntries(
          Object.entries(entry.props).filter(([name]) => !removed.includes(name)),
        ),
      },
    });
  const variants = (catalog: Catalog) =>
    [catalog, structuredClone(catalog), JSON.parse(JSON.stringify(catalog)) as Catalog] as const;
  const advice = 'Instruction displayed when no single spec is supplied.';
  for (const verbosity of [undefined, 'compact'] as const) {
    for (const closedTree of [false, true]) {
      const options = { verbosity, closedTree, guidance: 'available-props' } as const;
      for (const guidance of [undefined, 'available-props'] as const) {
        for (const kept of variants(narrow('autoplay'))) {
          const result = catalogPrompt(kept, { ...options, guidance });
          expect(result.ok && result.artifact).toContain(advice);
        }
        for (const removed of variants(narrow('spec'))) {
          const result = catalogPrompt(removed, { ...options, guidance });
          expect(result.ok && result.artifact).not.toContain(advice);
          expect(result.ok && result.artifact).not.toContain('Supply one scene spec.');
        }
      }
    }
  }
});
