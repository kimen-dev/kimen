import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('specifies the localized spoken outcome for both Markdown task states', () => {
  const feature = readFileSync(
    new URL('../../../specs/308-react-native-ai-conversation/feature.feature', import.meta.url),
    'utf8',
  );
  const scenario = feature.split('\n  # ').find((section) => section.startsWith('S5\n'));
  expect(scenario).toMatch(/localized labels for checked and unchecked Markdown tasks/u);
  expect(scenario).toMatch(/one announcement.*localized checked and unchecked labels/u);
});
