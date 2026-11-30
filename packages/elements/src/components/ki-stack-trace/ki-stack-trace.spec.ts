import { expect, it } from 'vitest';
import { parseStackTrace } from './ki-stack-trace.model';

it('parses Node project, Windows and runtime frames while keeping their raw lines', () => {
  const lines = [
    'Error: <value>',
    '    at update (/var/my project/run.ts:30:2)',
    '    at C:\\repo\\node_modules\\pkg\\src.ts:10:2',
    '    at node:internal/tasks:4:5',
    '    at eval (nested (source.ts:4:5), <anonymous>:1:8)',
  ];
  const frames = parseStackTrace(lines.join('\n'));
  expect(frames.map(({ raw }) => raw)).toEqual(lines);
  expect(frames[0]?.file).toBeUndefined();
  expect(frames[1]).toMatchObject({
    location: { file: '/var/my project/run.ts', line: 30, column: 2 },
    internal: false,
  });
  expect(frames[2]).toMatchObject({ file: 'C:\\repo\\node_modules\\pkg\\src.ts', internal: true });
  expect(frames[3]).toMatchObject({ file: 'node:internal/tasks', internal: true });
  expect(frames[4]?.file).toBeUndefined();
});

it('extracts locations with path parentheses and from bare async frames', () => {
  const trace = [
    '    at Object.<anonymous> (/repo/Test (copy)/index.cjs:4:2)',
    '    at async file:///repo/app.mjs:4:2',
  ].join('\n');
  expect(parseStackTrace(trace)).toMatchObject([
    {
      before: '    at Object.<anonymous> (',
      label: '/repo/Test (copy)/index.cjs:4:2',
      after: ')',
      location: { file: '/repo/Test (copy)/index.cjs', line: 4, column: 2 },
    },
    {
      before: '    at async ',
      label: 'file:///repo/app.mjs:4:2',
      after: '',
      location: { file: 'file:///repo/app.mjs', line: 4, column: 2 },
    },
  ]);
});
