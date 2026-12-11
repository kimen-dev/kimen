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
