const requiredSsrFiles = ['ssr-badge.browser.spec.ts', 'ssr-upgrade.browser.spec.ts'];

export function verifyBrowserDiscovery(modules, requireSsr = false) {
  const files = modules.filter((module) =>
    Array.from(module.children.allTests()).some((test) => {
      const { state } = test.result();
      return state === 'passed' || state === 'failed';
    }),
  );
  if (files.length === 0) return 'Browser target ran zero tests';
  if (!requireSsr) return undefined;
  const missing = requiredSsrFiles.filter(
    (file) => !files.some((module) => module.relativeModuleId === `browser-tests/${file}`),
  );
  return missing.length ? `Required SSR tests did not run in ${missing.join(', ')}` : undefined;
}

export default class RequiredBrowserTests {
  onTestRunEnd(modules) {
    const failure = verifyBrowserDiscovery(
      modules,
      process.env.KIMEN_REQUIRE_SSR_DISCOVERY === '1',
    );
    if (failure) {
      process.stderr.write(`${failure}\n`);
      process.exitCode = 1;
    }
  }
}
