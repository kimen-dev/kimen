export default async function* requiredNodeBrowserTests(events) {
  let executed = false;
  for await (const event of events) {
    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    const { name, file, details, skip, todo } = event.data;
    // Node reports an empty file as one successful file-level test.
    if (name !== file && details.type === 'test' && !skip && !todo) executed = true;
  }
  if (!executed) {
    process.exitCode = 1;
    yield 'Browser target ran zero tests\n';
  }
}
