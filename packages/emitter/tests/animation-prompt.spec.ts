// @spec:301-catalog-host-options
import { animationCatalog } from '@kimen/catalog/animation';
import { expect, it } from 'vitest';
import { catalogPrompt } from '../src/prop-aware-prompt.js';

it('S1 preserves Animation guidance bindings and drops them when the scene spec is removed', () => {
  const tag = 'ki-scene-agent-loop';
  const entry = animationCatalog.components[tag];
  const narrow = (...removed: string[]) => ({
    ...animationCatalog,
    restricted: true as const,
    components: {
      [tag]: {
        ...entry,
        props: Object.fromEntries(
          Object.entries(entry.props).filter(([name]) => !removed.includes(name)),
        ),
      },
    },
  });
  const advice = 'Instruction displayed when no single spec is supplied.';
  for (const verbosity of [undefined, 'compact'] as const) {
    for (const closedTree of [false, true]) {
      const options = { verbosity, closedTree, guidance: 'available-props' } as const;
      const kept = catalogPrompt(narrow('autoplay'), options);
      expect(kept.ok && kept.artifact).toContain(advice);
      for (const guidance of [undefined, 'available-props'] as const) {
        const removed = catalogPrompt(narrow('spec'), { ...options, guidance });
        expect(removed.ok && removed.artifact).not.toContain(advice);
        expect(removed.ok && removed.artifact).not.toContain('Supply one scene spec.');
      }
    }
  }
});
