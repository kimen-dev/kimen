// @spec:313-consumer-theme-build
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../theme-checker/cli.mjs', import.meta.url));

async function project(t, tokens = {}, overrides = {}) {
  const cwd = await mkdtemp(join(tmpdir(), 'kimen-theme-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const config = {
    version: 1,
    name: 'field-notes',
    base: 'onmars',
    sources: ['common.tokens.json'],
    light: [],
    dark: [],
    contrast: { light: [], dark: [] },
    reducedTransparency: { light: [], dark: [] },
    density: { default: [], compact: [], touch: [] },
    output: { css: 'out/theme.css', compiled: 'out/theme.json' },
    ...overrides,
  };
  const write = (file, value) => writeFile(join(cwd, file), JSON.stringify(value));
  await write('kimen-theme.json', config);
  await write('common.tokens.json', tokens);
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
  return {
    run,
    write,
    build: () => run('build-theme', 'kimen-theme.json'),
    read: (file, encoding = 'utf8') => readFile(join(cwd, file), encoding),
    css: join(cwd, config.output.css),
  };
}

const value = ($value, $type = 'color') => ({ $value, $type });
const passed = (result) => assert.equal(result.status, 0, result.stderr + result.stdout);
function failed(result, message) {
  assert.equal(result.status, 1, result.stderr + result.stdout);
  assert.match(result.stderr + result.stdout, message);
}

test('S1: resolves application aliases, both schemes, preferences and density into versioned profiles', async (t) => {
  const fixture = await project(
    t,
    {
      app: { ink: value('#062d25') },
      ki: { text: { 'high-em': value('{app.ink}') } },
    },
    {
      dark: ['dark.tokens.json'],
      contrast: { light: ['contrast.tokens.json'], dark: [] },
      density: { default: [], compact: ['compact.tokens.json'], touch: [] },
    },
  );
  await fixture.write('dark.tokens.json', { app: { ink: value('#f1fff8') } });
  await fixture.write('contrast.tokens.json', {
    app: { 'supporting-ink': value('#001a14') },
    ki: { 'contrast-more': { text: { supporting: value('{app.supporting-ink}') } } },
  });
  await fixture.write('compact.tokens.json', {
    app: { 'density-scale': value(0.8, 'number') },
    ki: { density: { 'space-scale': value('{app.density-scale}', 'number') } },
  });
  passed(fixture.build());
  passed(fixture.run('check-theme', '--contrast', fixture.css));
  const compiled = JSON.parse(await fixture.read('out/theme.json'));
  assert.equal(compiled.version, 1);
  assert.equal(compiled.name, 'field-notes');
  const { profiles } = compiled;
  assert.equal(Object.keys(profiles).length, 18);
  assert.deepEqual(profiles['light/default/default']['ki-text-high-em'], {
    type: 'color',
    value: '#062d25',
  });
  assert.equal(profiles['dark/default/default']['ki-text-high-em'].value, '#f1fff8');
  assert.equal(profiles['light/compact/contrast-more']['ki-text-supporting'].value, '#001a14');
  assert.equal(profiles['light/compact/default']['ki-density-space-scale'].value, 0.8);
  assert.equal(profiles['light/default/default']['ki-density-space-scale'].value, 1);
  assert.ok(Object.hasOwn(profiles['light/default/default'], 'ki-calendar-padding'));
});

test('S2: reports unresolved values, private references and invalid config versions', async (t) => {
  const fixture = await project(t);
  passed(fixture.build());
  const css = await fixture.read('out/theme.css', null);
  const compiled = await fixture.read('out/theme.json', null);
  for (const [invalid, diagnostic] of [
    ['{app.missing}', /app\.missing/u],
    ['{ki.foundation.onmars-v2.bg}', /private.*ki\.foundation\.onmars-v2\.bg/u],
    ['var(--_ki-backdrop-filter-default)', /private.*--_ki-backdrop-filter-default/u],
    ['var(--app-ink, #123456)', /unresolved.*--app-ink/u],
    ['{ki.text.high-em}', /cycle|circular/u],
  ]) {
    await fixture.write('common.tokens.json', { ki: { text: { 'high-em': value(invalid) } } });
    failed(fixture.build(), diagnostic);
    assert.deepEqual(await fixture.read('out/theme.css', null), css);
    assert.deepEqual(await fixture.read('out/theme.json', null), compiled);
  }
  const unsupported = await project(t, {}, { version: 2 });
  failed(unsupported.build(), /version/u);
});

test('S1 S4 S6: rejects a success and danger ink cycle across schemes', async (t) => {
  const fixture = await project(
    t,
    {},
    { light: ['light.tokens.json'], dark: ['dark.tokens.json'] },
  );
  await fixture.write('light.tokens.json', {});
  await fixture.write('dark.tokens.json', {});
  passed(fixture.build());
  const css = await fixture.read('out/theme.css');
  const compiled = await fixture.read('out/theme.json');
  const inkName = (tone) => `--ki-button-primary-${tone}-rest-fg`;
  const inkAlias = (from, to) => ({
    ki: {
      button: { primary: { [from]: { rest: { fg: value(`{ki.button.primary.${to}.rest.fg}`) } } } },
    },
  });
  const success = `var(${inkName('success')})`;
  const danger = `var(${inkName('danger')})`;
  const diagnostic =
    /under default (?=.*--ki-button-primary-success-rest-fg)(?=.*--ki-button-primary-danger-rest-fg).* is a cycle/u;

  await t.test('build-theme', async () => {
    await fixture.write('light.tokens.json', inkAlias('success', 'danger'));
    await fixture.write('dark.tokens.json', inkAlias('danger', 'success'));
    failed(fixture.build(), diagnostic);
    assert.equal(await fixture.read('out/theme.css'), css);
    assert.equal(await fixture.read('out/theme.json'), compiled);
  });

  await t.test('check-theme --contrast', async () => {
    const edited = css.replace(
      /^ {2}--ki-button-primary-(success|danger)-rest-fg: [^\n]+/gmu,
      (_, tone) =>
        `  ${inkName(tone)}: ${tone === 'success' ? `light-dark(${danger}, #fff)` : `light-dark(#fff, ${success})`};`,
    );
    assert.notEqual(edited, css);
    await writeFile(fixture.css, edited);
    failed(fixture.run('check-theme', '--contrast', fixture.css), diagnostic);
  });
});

test('S3 S4: verifies complete stylesheets and reports separate text and non-text thresholds', async (t) => {
  const fixture = await project(t);
  passed(fixture.build());
  const css = await fixture.read('out/theme.css');
  const changes = [
    [/^ {2}--ki-button-md-height: [^\n]+\n/mu, '', /missing.*--ki-button-md-height/iu],
    [
      /^ {2}--ki-text-high-em: [^\n]+/mu,
      '  --ki-text-high-em: var(--ki-surface-s0);',
      /--ki-text-high-em on --ki-surface-s0: 1 \(min 4\.5/u,
    ],
    [
      /^ {2}--ki-mobile-nav-indicator-fg: [^\n]+/mu,
      '  --ki-mobile-nav-indicator-fg: var(--ki-mobile-nav-bg);',
      /--ki-mobile-nav-indicator-fg on --ki-mobile-nav-bg: 1 \(min 3/u,
    ],
  ];
  for (const [pattern, replacement, diagnostic] of changes) {
    const broken = css.replace(pattern, replacement);
    assert.notEqual(broken, css);
    await writeFile(fixture.css, broken);
    failed(fixture.run('check-theme', '--contrast', fixture.css), diagnostic);
  }
  await writeFile(fixture.css, css + '\n:root { --ki-text-high-em: white !important; }\n');
  failed(fixture.run('check-theme', '--contrast', fixture.css), /stylesheet format/u);
});

test('S5 S6: rejects a transparent base independently and preserves both validated outputs', async (t) => {
  const fixture = await project(t);
  passed(fixture.build());
  const css = await fixture.read('out/theme.css');
  const compiled = await fixture.read('out/theme.json');
  for (const [token, message] of [
    [{ surface: { base: value('rgba(255, 255, 255, 0.999)') } }, /ki-surface-base must be opaque/u],
    [
      { text: { 'high-em': value('{ki.surface.s0}') } },
      /--ki-text-high-em on --ki-surface-s0: 1 \(min 4\.5/u,
    ],
  ]) {
    await fixture.write('common.tokens.json', { ki: token });
    failed(fixture.build(), message);
    assert.equal(await fixture.read('out/theme.css'), css);
    assert.equal(await fixture.read('out/theme.json'), compiled);
  }
  const translucent = css.replace(
    /^ {2}--ki-surface-base: [^\n]+/mu,
    '  --ki-surface-base: light-dark(#fff, rgba(0, 0, 0, 0.9));',
  );
  assert.notEqual(translucent, css);
  await writeFile(fixture.css, translucent);
  failed(
    fixture.run('check-theme', '--contrast', fixture.css),
    /dark\/default.*ki-surface-base must be opaque/u,
  );

  const incomplete = await project(t, {}, { base: null });
  failed(incomplete.build(), /missing.*public token/iu);
});

test('S11: explains how to check a partial override instead of only counting missing tokens', async (t) => {
  const fixture = await project(t);
  // Nothing has been built, so the output folder does not exist yet.
  await mkdir(dirname(fixture.css), { recursive: true });
  await writeFile(fixture.css, "[data-ki-theme='brand'] {\n  --ki-color-brand-500: #0b6e4f;\n}\n");
  const result = fixture.run('check-theme', '--contrast', fixture.css);
  failed(result, /theme: missing \d+ public token\(s\): --ki-/u);
  failed(result, /--contrast checks a complete theme/u);
  failed(result, /check-theme without --contrast/u);
  failed(result, /"base": "onmars".*build-theme/u);
  passed(fixture.run('check-theme', fixture.css));

  const incomplete = await project(t, {}, { base: null });
  const compiled = incomplete.build();
  assert.doesNotMatch(compiled.stderr + compiled.stdout, /--contrast checks a complete theme/u);
});

test('S4: composite a translucent page once when checking a transparent card', async (t) => {
  const fixture = await project(t);
  passed(fixture.build());
  const css = await fixture.read('out/theme.css');
  const replacements = new Map([
    ['surface-base', '#000'],
    ['surface-s0', 'light-dark(rgba(255, 255, 255, 0.5), #111)'],
    ['card-bg', 'transparent'],
    ['card-fg', '#333'],
  ]);
  const broken = css.replace(/^ {2}--ki-([a-z0-9-]+): [^\n]+/gmu, (line, name) =>
    replacements.has(name) ? `  --ki-${name}: ${replacements.get(name)};` : line,
  );
  await writeFile(fixture.css, broken);
  failed(
    fixture.run('check-theme', '--contrast', fixture.css),
    /light\/default --ki-card-fg on --ki-card-bg: 3\.[0-9]+ \(min 4\.5\)/u,
  );
});

const policyCases = [
  {
    label: 'a chart series at 1:1',
    file: 'common.tokens.json',
    source: { ki: { chart: { 8: value('{ki.chart.bg}') } } },
    property: 'chart-8',
    expression: 'var(--ki-chart-bg)',
    diagnostic: /--ki-chart-8 on --ki-chart-bg: 1 \(min 3\)/u,
  },
  {
    label: 'more-contrast supporting text at 6.10:1',
    file: 'contrast.tokens.json',
    source: { ki: { 'contrast-more': { text: { supporting: value('#626262') } } } },
    property: 'contrast-more-text-supporting',
    expression: 'light-dark(#626262, #ffffff)',
    diagnostic: /light\/contrast-more --ki-text-supporting on --ki-surface-s0: 6\.0997 \(min 7/u,
  },
];

for (const { label, file, source, property, expression, diagnostic } of policyCases) {
  test(`S4 S6: the build and checker reject ${label}`, async (t) => {
    const fixture = await project(
      t,
      {},
      { contrast: { light: ['contrast.tokens.json'], dark: [] } },
    );
    await fixture.write('contrast.tokens.json', {});
    passed(fixture.build());
    const css = await fixture.read('out/theme.css');
    const compiled = await fixture.read('out/theme.json');
    await fixture.write(file, source);
    failed(fixture.build(), diagnostic);
    assert.equal(await fixture.read('out/theme.css'), css);
    assert.equal(await fixture.read('out/theme.json'), compiled);

    const edited = css
      .split('\n')
      .map((line) =>
        line.startsWith(`  --ki-${property}: `) ? `  --ki-${property}: ${expression};` : line,
      )
      .join('\n');
    assert.notEqual(edited, css);
    await writeFile(fixture.css, edited);
    failed(fixture.run('check-theme', '--contrast', fixture.css), diagnostic);
  });
}

for (const layer of ['compact', 'contrast']) {
  test(`S1 S6: a ${layer} helper cannot change the default public ink`, async (t) => {
    const file = 'layer.tokens.json';
    const fixture = await project(
      t,
      {
        app: { ink: value('#062d25'), 'shared-ink': value('{app.ink}') },
        ki: { text: { 'high-em': value('{app.shared-ink}') } },
      },
      layer === 'compact'
        ? { dark: ['dark.tokens.json'], density: { default: [], compact: [file], touch: [] } }
        : { dark: ['dark.tokens.json'], contrast: { light: [file], dark: [] } },
    );
    await fixture.write('dark.tokens.json', { app: { ink: value('#f1fff8') } });
    await fixture.write(file, {});
    passed(fixture.build());
    const css = await fixture.read('out/theme.css');
    const compiled = await fixture.read('out/theme.json');
    await fixture.write(file, { app: { ink: value(layer === 'compact' ? '#fff' : '#17392f') } });
    failed(fixture.build(), /app\.ink.*ki\.text\.high-em/u);
    assert.equal(await fixture.read('out/theme.css'), css);
    assert.equal(await fixture.read('out/theme.json'), compiled);
  });
}

test('S1 S6: a mode-dependent compact value must agree with the serialized stylesheet', async (t) => {
  const fixture = await project(
    t,
    {},
    { density: { default: [], compact: ['compact.tokens.json'], touch: [] } },
  );
  await fixture.write('compact.tokens.json', {
    ki: { density: { 'control-offset': value('{ki.focus.ring-width}', 'dimension') } },
  });
  failed(fixture.build(), /compact\/contrast-more: --ki-density-control-offset differs between/u);
  await assert.rejects(fixture.read('out/theme.css'), { code: 'ENOENT' });
  await assert.rejects(fixture.read('out/theme.json'), { code: 'ENOENT' });
});

test('S1 S6: a preference override cannot change standard ink through a public alias', async (t) => {
  const fixture = await project(
    t,
    { ki: { text: { 'high-em': value('{ki.contrast-more.text.supporting}') } } },
    { contrast: { light: ['contrast.tokens.json'], dark: [] } },
  );
  await fixture.write('contrast.tokens.json', {
    ki: { 'contrast-more': { text: { supporting: value('#001a14') } } },
  });
  failed(
    fixture.build(),
    /ki\.contrast-more\.text\.supporting.*ki\.text\.high-em.*outside this layer/u,
  );
});

test('S1 S6: a scheme helper cannot directly redefine a preference token', async (t) => {
  const fixture = await project(
    t,
    { app: { ink: value('#062d25') }, ki: { text: { 'high-em': value('{app.ink}') } } },
    { dark: ['dark.tokens.json'], contrast: { light: [], dark: ['contrast.tokens.json'] } },
  );
  await fixture.write('dark.tokens.json', { app: { ink: value('#f1fff8') } });
  await fixture.write('contrast.tokens.json', {
    ki: { 'contrast-more': { text: { supporting: value('{app.ink}') } } },
  });
  failed(
    fixture.build(),
    /dark.*app\.ink.*ki\.contrast-more\.text\.supporting.*outside this layer/u,
  );
});

test("S8: explains how to check a theme based on Kimen's own stylesheet", async (t) => {
  const fixture = await project(t);
  const shipped = fileURLToPath(new URL('../dist/css/tokens.css', import.meta.url));
  const result = fixture.run('check-theme', '--contrast', shipped);
  failed(result, /stylesheet format/u);
  assert.match(result.stdout, /kimen-tokens build-theme/u);
  assert.match(result.stdout, /"base": "onmars"/u);
  assert.doesNotMatch(result.stdout, /--ki-color-gray-50/u);
});

test('S9 S10: warns about a half-changed ramp and explains the contrast it breaks', async (t) => {
  const fixture = await project(t, { ki: { color: { brand: { 500: value('#1d4fb8') } } } });
  const result = fixture.build();
  assert.match(
    result.stderr,
    /warning: field-notes sets 1 of 11 brand tones \(500\) in both schemes\..*Supply the complete ki\.color\.brand ramp\./u,
  );
  failed(
    result,
    /--ki-button-ghost-neutral-hover-fg on --ki-button-ghost-neutral-hover-bg over --ki-surface-s4: 4\.41\d* \(min 4\.5\)\. --ki-button-ghost-neutral-hover-fg is #[0-9a-f]{6} from ki\.text\.[a-z-]+; the background paints #[0-9a-f]{6} from ki\.color\.brand\.[\w-]+\. Darken ki\.text\.[a-z-]+ to #[0-9a-f]{6} or change the background\./u,
  );
});

test('S9: a complete ramp, or none, builds without a warning', async (t) => {
  const seeded = await project(t);
  const plain = seeded.build();
  passed(plain);
  assert.doesNotMatch(plain.stderr, /warning:/u);
  const { profiles } = JSON.parse(await seeded.read('out/theme.json'));
  const light = profiles['light/default/default'];
  const steps = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
  const gray = Object.fromEntries(
    steps.map((step) => {
      const { type, value: color } = light[`ki-color-gray-${step}`];
      return [step, value(color, type)];
    }),
  );
  const complete = await project(t, {}, { light: ['light.tokens.json'] });
  await complete.write('light.tokens.json', { ki: { color: { gray } } });
  const result = complete.build();
  passed(result);
  assert.doesNotMatch(result.stderr, /warning:/u);
});
