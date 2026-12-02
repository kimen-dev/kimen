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

it('documents AI provenance on the accessible affix, separately from the field qualifier', () => {
  const input = manifest['ki-input'];
  const guidance = input.memberGuidance['slot:end'].text;
  const exclusion = input.exclusions.find(({ members }) =>
    members.includes('prop:aiSuggestionText'),
  );
  const generated = readFileSync(new URL('../src/generated/ki-input.ts', import.meta.url), 'utf8');
  expect(guidance).toMatch(/accessible.*accessibilityLabel/u);
  expect(guidance).not.toContain('labelHint');
  expect(exclusion?.reason).not.toContain('labelHint');
  expect(generated).toContain(guidance);
});
