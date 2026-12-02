import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import manifest from '../native-components.json' with { type: 'json' };

it('excludes DOM AI provenance discovery from the native input contract', () => {
  const exclusion = manifest['ki-input'].exclusions.find(({ members }) =>
    members.includes('prop:aiSuggestionText'),
  );
  expect(exclusion?.reason).toMatch(/AI label|provenance/iu);
  expect(
    readFileSync(new URL('../src/generated/ki-input.ts', import.meta.url), 'utf8'),
  ).not.toMatch(/\baiSuggestionText\?:/u);
});
