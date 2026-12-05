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

it('documents length enforcement for user edits and host drafts in native textarea signature help', () => {
  const generated = readFileSync(
    new URL('../src/generated/ki-textarea.ts', import.meta.url),
    'utf8',
  );
  const help = generated.match(/\/\*\*\s*\* ([^\n]+)\s*\*\/\s+maxlength\?:/u)?.[1] ?? '';
  expect(help).toMatch(/soft mode keeps longer user edits/iu);
  expect(help).toMatch(/hard mode uses the platform limit/iu);
  expect(help).toMatch(/can count CRLF before line endings are normalized/iu);
  expect(help).toMatch(/both modes validate host-supplied drafts/iu);
});

it('documents cached form order after an idle move in the guide and the S1 matrix row', () => {
  const guide = readFileSync(new URL('../docs/forms-composites.md', import.meta.url), 'utf8');
  const spec = readFileSync(
    new URL('../../../specs/281-react-native-form-composites/spec.md', import.meta.url),
    'utf8',
  );
  const form = spec.split('\n### ki-form\n')[1]?.split('\n### ', 1)[0];
  const order = form?.split('\n').find((line) => line.startsWith('| S1 |')) ?? '';

  for (const source of [guide, order]) {
    const text = source.replaceAll(/\s+/gu, ' ').toLowerCase();
    expect.soft(text).toContain('first operation after a move without a layout event');
    expect.soft(text).toContain('previous order and schedule a refresh, even several frames later');
    expect.soft(text).toContain('field or container layout schedules a refresh');
  }
});

it('S34 generates controlled Select value guidance for each platform', () => {
  const nativeSource = readFileSync(
    new URL('../src/generated/ki-select.ts', import.meta.url),
    'utf8',
  );
  const nativeDoc = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s+value\?: string;/u.exec(nativeSource)?.[1];
  expect(nativeDoc).toContain('Controlled selection, like TextInput');
  expect(nativeDoc).toContain('Update it in onChange to accept a choice');
  expect(nativeDoc).toContain('Omit value to release control');
  expect(nativeDoc).toContain('An explicit empty string selects an empty-valued option');
  expect(nativeDoc).not.toMatch(/\battribute\b|\breset\b/iu);

  const webSource = readFileSync(
    new URL('../../elements/generated/docs.json', import.meta.url),
    'utf8',
  );
  const select = JSON.parse(webSource).components.find(({ tag }) => tag === 'ki-select');
  expect(select.props.find(({ name }) => name === 'value').docs).toContain(
    'initial and reset value',
  );
});
