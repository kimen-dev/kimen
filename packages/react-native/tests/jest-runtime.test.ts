import { dirname, join } from 'node:path';
import { expect, it, jest } from '@jest/globals';

it('resolves Babel helpers from the native package when transforming shared source', () => {
  const { moduleNameMapper } = jest.requireActual<{
    moduleNameMapper: Record<string, string>;
  }>('../jest.config.cjs');
  const helper = '@babel/runtime/helpers/interopRequireDefault';
  const alias = Object.entries(moduleNameMapper).find(([pattern]) =>
    new RegExp(pattern).test(helper),
  );
  expect(alias).toBeDefined();
  const [pattern, target] = alias ?? [];
  const runtime = dirname(
    require.resolve('@babel/runtime/package.json', { paths: [join(__dirname, '..')] }),
  );
  expect(helper.replaceAll(new RegExp(pattern ?? '', 'g'), target ?? '')).toBe(
    join(runtime, 'helpers/interopRequireDefault'),
  );
});
