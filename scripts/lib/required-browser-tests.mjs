const requiredSsrTests = {
  'ssr-badge.browser.spec.ts': [
    'S1, S4, S13: the static badge remains styled and readable through all three SSR modes',
  ],
  'ssr-forms.browser.spec.ts': [
    'S16: native forms keep their ownership, validity and submitted values without scripts',
  ],
  'ssr-slot-styles.browser.spec.ts': [
    'S2: documented slots keep their computed styles and focus appearance in scoped HTML',
  ],
  'ssr-upgrade.browser.spec.ts': [
    ...['disabled', 'delayed', 'normal'].map(
      (mode) => `S17: native form state in ${mode} mode (form)`,
    ),
    'S17: native form state in delayed mode (form-direct)',
    'S19: Dismiss leaves the tab order until its original action works',
  ],
};

export function verifyBrowserDiscovery(modules, requireSsr = false, specifications = []) {
  const failures = [];
  const files = new Map();
  const projects = new Map(specifications.map(({ project }) => [project, 0]));
  for (const module of modules) {
    const tests = Array.from(module.children.allTests());
    const executed = tests.filter((test) => ['passed', 'failed'].includes(test.result().state));
    const file = module.relativeModuleId;
    if (!tests.length) failures.push(`${file} registered zero tests`);
    files.set(file, executed);
    projects.set(module.project, (projects.get(module.project) ?? 0) + executed.length);
    const strict = requireSsr || file.startsWith('browser-tests/ssr-');
    // Ordinary suites have engine-specific capability tests. A runtime skip
    // may count only once its callback starts. SSR scenarios require a result.
    const expected = strict
      ? tests
      : tests.filter((test) => ['run', 'only'].includes(test.options?.mode));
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
    for (const [file, names] of Object.entries(requiredSsrTests)) {
      const executed = files.get(`browser-tests/${file}`) ?? [];
      for (const name of names) {
        if (!executed.some((test) => test.name === name)) {
          failures.push(`${file} did not execute "${name}"`);
        }
      }
    }
  }
  return failures.length ? failures.join('\n') : undefined;
}

export default class RequiredBrowserTests {
  onTestRunStart(specifications) {
    this.specifications = specifications;
  }

  onTestRunEnd(modules) {
    const failure = verifyBrowserDiscovery(
      modules,
      process.env.KIMEN_REQUIRE_SSR_DISCOVERY === '1',
      this.specifications,
    );
    if (failure) {
      process.stderr.write(`${failure}\n`);
      process.exitCode = 1;
    }
  }
}
