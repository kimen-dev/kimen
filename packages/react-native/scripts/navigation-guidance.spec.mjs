import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('R12 the generated toolbar prop describes native traversal', () => {
  const source = readFileSync(
    new URL('../src/generated/ki-button-group.ts', import.meta.url),
    'utf8',
  );
  const description = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s+toolbar\?:/u.exec(source)?.[1];
  expect(description).toContain('each enabled action');
  expect(description).toContain('platform focus');
  expect(description).not.toMatch(/one Tab stop|Arrow|Home|End/u);
});
