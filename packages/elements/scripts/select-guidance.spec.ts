// @spec:005-ki-select
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';

it('S27 documents closed-state typeahead in the contract and generated agent guidance', async () => {
  const [contract, docs] = await Promise.all([
    readFile(
      new URL('../../../specs/005-ki-select/contracts/select-contract.md', import.meta.url),
      'utf8',
    ),
    readFile(new URL('../generated/docs.json', import.meta.url), 'utf8'),
  ]);
  const manifest = JSON.parse(docs) as { components: { tag: string; docs: string }[] };
  const select = manifest.components.find(({ tag }) => tag === 'ki-select');
  expect(contract).toMatch(/typeahead opens the list on the matching enabled option/u);
  expect(select?.docs).toContain('typeahead opens the list on the matching enabled option');
});
