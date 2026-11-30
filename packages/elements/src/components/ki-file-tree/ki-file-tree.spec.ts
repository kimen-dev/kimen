import { expect, it } from 'vitest';
import { fileHierarchy, readFiles } from './file-hierarchy';

it('groups shared folders while preserving literal paths and the first duplicate file', () => {
  const tree = fileHierarchy([
    { path: 'src/main.ts', status: 'added' },
    { path: 'src/main.ts', status: 'deleted' },
    { path: 'src/<draft>.md' },
  ]);
  expect(tree[0]?.children?.map(({ path, file }) => [path, file?.status])).toEqual([
    ['src/main.ts', 'added'],
    ['src/<draft>.md', undefined],
  ]);
});

it('reads plain file records and rejects malformed records and traversal segments', () => {
  expect(readFiles('[null,{"path":1},{"path":"a/../b"},{"path":"ok","status":"added"}]')).toEqual([
    { path: 'ok', status: 'added' },
  ]);
});
