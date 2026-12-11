import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const elements = new URL('../', import.meta.url);
const generator = await import(new URL('scripts/generate-locales.mjs', elements));

const docs = (props) => ({ components: [{ tag: 'ki-x', props }] });
const prop = (name, value, extra = {}) => ({
  name,
  type: 'string',
  default: value,
  ...extra,
});

test('@spec:322-built-in-text-locales#S12 the base holds the literal text defaults only', () => {
  const base = generator.deriveLocaleBase(
    docs([
      prop('closeLabel', "'Close'"),
      prop('copyErrorLabel', '"Couldn\'t copy"'),
      prop('heading', "'Plan'"),
      prop('emptyLabel', "''"),
      prop('value', "'on'"),
      prop('iconName', "'plus'"),
      prop('openLabel', 'DEFAULT_OPEN'),
      prop('reorderHelp', "'Use Alt+Left'"),
      prop('count', '3', { type: 'number' }),
    ]),
  );
  assert.deepEqual(base, {
    'ki-x': {
      closeLabel: 'Close',
      copyErrorLabel: "Couldn't copy",
      heading: 'Plan',
      reorderHelp: 'Use Alt+Left',
    },
  });
});

test('@spec:322-built-in-text-locales#S12 a string or undefined property with a literal default holds built-in text', () => {
  const base = generator.deriveLocaleBase(
    docs([
      prop('closeLabel', "'Close'", { type: 'string | undefined' }),
      prop('label', 'undefined', { type: 'string | undefined' }),
      prop('audioTitle', "'Audio player'", { type: 'string | undefined' }),
      prop('openLabel', "'Open'", { type: 'boolean | string' }),
    ]),
  );
  assert.deepEqual(base, { 'ki-x': { audioTitle: 'Audio player', closeLabel: 'Close' } });
});

// The English a component keeps in a `const NAME = '...'` for the moment its
// property is blank or removed, as the key it translates under.
const fallbacks = [
  ['ki-audio', 'DEFAULT_TITLE', 'audioTitle'],
  ['ki-audio', 'DEFAULT_TIME_LABEL', 'timeLabel'],
  ['ki-breadcrumb', 'DEFAULT_LABEL', 'label'],
  ['ki-breadcrumb', 'DEFAULT_MORE_LABEL', 'moreLabel'],
  ['ki-citation', 'DEFAULT_LABEL', 'labelTemplate'],
  ['ki-code-block', 'DEFAULT_LABEL', 'label'],
  ['ki-copy-button', 'DEFAULT_LABEL', 'label'],
  ['ki-drawer', 'DEFAULT_CLOSE_LABEL', 'closeLabel'],
  ['ki-popover', 'DEFAULT_LABEL', 'label'],
  ['ki-show-more', 'DEFAULT_ALL_LINES_LABEL', 'allLinesLabel'],
  ['ki-show-more', 'DEFAULT_CODE_PREVIEW_LABEL', 'codePreviewLabel'],
  ['ki-slider', 'DEFAULT_LABEL', 'label'],
  ['ki-slider', 'MAXIMUM_LABEL', 'maximumLabel'],
  ['ki-slider', 'MINIMUM_LABEL', 'minimumLabel'],
  ['ki-sources', 'DEFAULT_ONE', 'sourceCountLabel'],
  ['ki-sources', 'DEFAULT_MANY', 'sourcesCountLabel'],
  ['ki-stepper', 'COUNT_LABEL', 'countLabel'],
  ['ki-stepper', 'SUMMARY_LABEL', 'summaryLabel'],
  ['ki-timeline-item', 'DEFAULT_DETAILS_LABEL', 'detailsLabel'],
  ['ki-top-nav', 'DEFAULT_LABEL', 'label'],
  ['ki-top-nav', 'DEFAULT_NAVIGATION_LABEL', 'navigationLabel'],
  ['ki-top-nav', 'DEFAULT_OVERFLOW_LABEL', 'overflowLabel'],
];

test('@spec:322-built-in-text-locales#S12 the fallback English in each component file is the base text', async () => {
  const contract = JSON.parse(await readFile(new URL('generated/docs.json', elements), 'utf8'));
  const base = generator.deriveLocaleBase(contract);
  for (const [tag, constant, key] of fallbacks) {
    const source = await readFile(new URL(`src/components/${tag}/${tag}.tsx`, elements), 'utf8');
    const match = new RegExp(`^const ${constant} = '([^']*)';$`, 'mu').exec(source);
    assert.ok(match, `${tag} declares ${constant}`);
    assert.equal(base[tag]?.[key], match[1], `${tag} ${key}`);
  }
});

test('@spec:322-built-in-text-locales#S12 the committed English base is derived from the component docs', async () => {
  const contract = JSON.parse(await readFile(new URL('generated/docs.json', elements), 'utf8'));
  const committed = await readFile(new URL('src/locales/en.ts', elements), 'utf8');
  assert.equal(committed, generator.englishModule(generator.deriveLocaleBase(contract)));
});

test('@spec:322-built-in-text-locales#S12 every pack file is covered by the completeness spec', async () => {
  const data = await generator.readLocaleData();
  const spec = await readFile(new URL('src/locales/locale-packs.spec.ts', elements), 'utf8');
  for (const tag of Object.keys(data).filter((name) => name !== 'en')) {
    assert.match(spec, new RegExp(`from './${tag}'`, 'u'), `${tag} is missing from the spec`);
  }
});

test('@spec:322-built-in-text-locales#S2 the generated modules register a pack on import', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'kimen-locale-modules-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const output = join(directory, 'locales');
  await generator.generateLocaleModules({
    output,
    data: await generator.readLocaleData(),
    registry: await readFile(new URL('src/utils/locale-registry.ts', elements), 'utf8'),
  });
  const files = new Set(await readdir(output));
  for (const name of [
    '_registry.mjs',
    '_pack.d.ts',
    '_en.js',
    '_es.js',
    'es.js',
    'index.js',
    'index.d.ts',
  ]) {
    assert.ok(files.has(name), `missing ${name}`);
  }

  const registry = await import(pathToFileURL(join(output, '_registry.mjs')));
  assert.equal(registry.localizeText('ki-dialog', 'closeLabel', 'Close', 'es'), 'Close');
  await import(pathToFileURL(join(output, 'es.js')));
  assert.equal(registry.localizeText('ki-dialog', 'closeLabel', 'Close', 'es'), 'Cerrar');
  assert.equal(registry.localizeText('ki-dialog', 'closeLabel', 'Quitar', 'es'), 'Quitar');
  assert.equal(registry.localizeText('ki-dialog', 'closeLabel', 'Close', 'es-ES'), 'Cerrar');

  const api = await import(pathToFileURL(join(output, 'index.js')));
  api.setLocale('es');
  assert.equal(api.getLocale(), 'es');
  assert.equal(registry.localizeText('ki-dialog', 'closeLabel', 'Close'), 'Cerrar');
});

test('@spec:322-built-in-text-locales#S11 native imports the same registry and packs in place', async () => {
  const native = new URL('../react-native/', elements);
  const shared = JSON.parse(await readFile(new URL('shared-modules.json', native), 'utf8'));
  assert.equal(shared['locale-registry'], 'packages/elements/src/utils/locale-registry.ts');
  assert.equal(shared['locale-en'], 'packages/elements/src/locales/en.ts');
  assert.equal(shared['locale-es'], 'packages/elements/src/locales/es.ts');
  const { exports } = JSON.parse(await readFile(new URL('package.json', native), 'utf8'));
  assert.ok(exports['./locale'] && exports['./locales/es'], 'native locale entries');
});
