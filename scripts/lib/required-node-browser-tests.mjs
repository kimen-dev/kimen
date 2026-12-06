import { resolve } from 'node:path';

export default async function* requiredNodeBrowserTests(events) {
  const files = new Map();
  const required = JSON.parse(process.env.KIMEN_REQUIRED_NODE_TESTS ?? '{}');
  for await (const { type, data } of events) {
    if (!data?.file || !['test:enqueue', 'test:pass', 'test:fail'].includes(type)) continue;
    if (!files.has(data.file)) files.set(data.file, { registered: new Map(), executed: new Map() });
    const { registered, executed } = files.get(data.file);
    // Node reports an empty file as one successful file-level test.
    if (data.nesting === 0 && resolve(data.name) === resolve(data.file)) continue;
    const id = JSON.stringify([data.testId, data.line, data.column, data.nesting, data.name]);
    if (type === 'test:enqueue' && data.type === 'test') {
      registered.set(id, { name: data.name, count: (registered.get(id)?.count ?? 0) + 1 });
    }
    if (
      (type === 'test:pass' || type === 'test:fail') &&
      data.details.type === 'test' &&
      !data.skip &&
      !data.todo
    ) {
      executed.set(id, (executed.get(id) ?? 0) + 1);
    }
  }
  const failures = [];
  if (!files.size) failures.push('Node target ran zero tests');
  for (const [file, { registered, executed }] of files) {
    if (!executed.size) failures.push(`${file} ran zero tests`);
    for (const [id, { name, count }] of registered) {
      if ((executed.get(id) ?? 0) !== count) failures.push(`${file} did not execute "${name}"`);
    }
  }
  for (const [suffix, names] of Object.entries(required)) {
    const matched = [...files].find(([file]) => file.endsWith(`/${suffix}`))?.[1];
    const executedNames =
      matched && [...matched.executed.keys()].map((id) => matched.registered.get(id)?.name);
    for (const name of names) {
      if (!executedNames?.includes(name)) failures.push(`${suffix} did not execute "${name}"`);
    }
  }
  if (failures.length) {
    process.exitCode = 1;
    yield `${failures.join('\n')}\n`;
  }
}
