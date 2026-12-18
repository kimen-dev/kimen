import { fileURLToPath } from 'node:url';

const concurrency = Number(process.env['KIMEN_MUTATION_CONCURRENCY'] ?? 4);
if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
  throw new Error('KIMEN_MUTATION_CONCURRENCY must be a positive integer');
}

/**
 * Stable Stencil mutation policy. Node unit specs import the pure helpers from
 * instrumented source; browser specs consume dist/components. Rebuild that
 * output from instrumented source and build the tokens used by browser
 * fixtures in every sandbox.
 * T026 supplies all scope-specific paths and flags programmatically.
 *
 * @satisfies {import('@stryker-mutator/api/core').PartialStrykerOptions & {
 *   vitest: { configFile: string, related: boolean, dir: string, pool: string }
 * }}
 */
const config = {
  plugins: [
    '@stryker-mutator/vitest-runner',
    // Stryker resolves a relative plugin path against the working directory.
    fileURLToPath(new URL('./scripts/lib/stryker-stencil-prop-getters.mjs', import.meta.url)),
  ],
  // Stencil cannot compile a @Prop() getter whose body is a mutant switch,
  // so those bodies are left unmutated (see the plugin above).
  ignorers: ['stencil-prop-getter'],
  ignorePatterns: [
    // Agent tooling tracks directory SYMLINKS: .claude/skills (Claude's view
    // of .agents/skills) and .agents/skills/kimen-* (links into
    // plugins/kimen/skills). fs.copyFile into the sandbox follows them and
    // fails (ENOTSUP/EISDIR). Agent tooling is never a mutation input anyway.
    '/.agents',
    '/.claude',
    '/.nx',
    '/.stryker-tmp',
    '/packages/*/dist',
    '/packages/elements/loader',
    '/reports',
    '/storybook-static',
    '/site-dist',
  ],
  testRunner: 'vitest',
  vitest: {
    configFile: 'vitest.mutation.elements.config.ts',
    related: false,
    dir: '.',
    // Stryker's default is worker threads, where a test that sets
    // process.env.TZ leaves Date in the runner's zone: the ki-calendar
    // daylight-saving spec failed the weekly initial run that way. Forks are
    // what Vitest uses everywhere else.
    pool: 'forks',
  },
  buildCommand: 'bash scripts/gates/build-mutation-elements.sh',
  // Each worker owns Chromium and Vitest. CI uses four; larger local machines
  // can explicitly budget more workers without changing the mutation policy.
  concurrency,
  coverageAnalysis: 'perTest',
  // The initial run executes every component browser spec once with per-test
  // coverage; on a CI runner that takes far longer than Stryker's 5-minute
  // default, which ended the run before any mutant was tested.
  dryRunTimeoutMinutes: 60,
  // A static mutant runs at module load, so Stryker reruns every browser spec
  // for it: 429 of them (8 %) took 98 % of the weekly slice and ran it past
  // the four-hour job limit. They are reported as ignored instead.
  ignoreStatic: true,
  thresholds: {
    high: 70,
    low: 70,
    break: 70,
  },
  reporters: ['clear-text', 'json'],
  incremental: true,
  allowEmpty: false,
};

export default config;
