const requiredSsrFiles = [
  'ssr-badge.browser.spec.ts',
  'ssr-forms.browser.spec.ts',
  'ssr-slot-styles.browser.spec.ts',
  'ssr-upgrade.browser.spec.ts',
];

export function verifyBrowserDiscovery(
  modules,
  requireSsr = false,
  specifications = [],
  registrations,
) {
  const failures = [];
  const files = new Map();
  const projects = new Map(specifications.map(({ project }) => [project, 0]));
  for (const module of modules) {
    const tests = Array.from(module.children.allTests());
    const executed = tests.filter((test) => ['passed', 'failed'].includes(test.result().state));
    const file = module.relativeModuleId;
    if (!tests.length) failures.push(`${file} registered zero tests`);
    files.set(file, executed);
    const registered = registrations?.get(module.id ?? file);
    // A shard can hold one project whose only test is a declared platform
    // exclusion. Its callback started, so the project was not lost.
    const started = tests.filter((test) => executed.includes(test) || test.attempts?.().length);
    projects.set(module.project, (projects.get(module.project) ?? 0) + started.length);
    const strict = requireSsr || file.startsWith('browser-tests/ssr-');
    // Ordinary suites have engine-specific capability tests. A runtime skip
    // may count only once its callback starts. SSR scenarios require a result.
    const expected = strict
      ? tests
      : tests.filter((test) => ['run', 'only'].includes(test.options?.mode));
    if (strict && registrations) {
      if (!registered?.length) failures.push(`${file} registered zero SSR scenarios`);
      const executedIds = new Set(executed.map((test) => test.id));
      for (const [id, name] of registered ?? []) {
        if (!executedIds.has(id)) failures.push(`${file} did not execute "${name}"`);
      }
    }
    for (const test of expected) {
      if (!executed.includes(test) && (strict || !test.attempts?.().length)) {
        failures.push(`${file} did not execute "${test.name}"`);
      }
    }
  }
  for (const { moduleId, project } of specifications) {
    if (!modules.some((module) => module.moduleId === moduleId && module.project === project)) {
      failures.push(`${moduleId} did not collect any tests`);
    }
  }
  if (!projects.size || [...projects.values()].some((count) => count === 0)) {
    failures.push('A selected browser project ran zero tests');
  }
  if (requireSsr) {
    for (const file of requiredSsrFiles) {
      if (!files.get(`browser-tests/${file}`)?.length) failures.push(`${file} ran zero tests`);
    }
  }
  return failures.length ? failures.join('\n') : undefined;
}

export default class RequiredBrowserTests {
  onTestRunStart(specifications) {
    this.specifications = specifications;
    this.registrations = new Map();
  }

  onTestModuleCollected(module) {
    this.registrations.set(
      module.id,
      Array.from(module.children.allTests(), ({ id, name }) => [id, name]),
    );
  }

  onTestRunEnd(modules) {
    const failure = verifyBrowserDiscovery(
      modules,
      process.env.KIMEN_REQUIRE_SSR_DISCOVERY === '1',
      this.specifications,
      this.registrations,
    );
    if (failure) {
      process.stderr.write(`${failure}\n`);
      process.exitCode = 1;
    }
  }
}
