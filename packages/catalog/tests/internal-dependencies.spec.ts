// @spec:304-elements-internal-dependencies
import { readFileSync } from 'node:fs';
import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Test the shipped Elements entry in a host.
import '../../elements/icons/minus.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Test the shipped Elements entry in a host.
import { defineWithDependencies } from '../../elements/loader/with-dependencies.js';
import { catalogData, preflightUiSpec, renderUiSpec, selectSpecIcons } from '../src/index.js';

afterEach(() => {
  Reflect.deleteProperty(globalThis, Symbol.for('kimen.spec-icons.v1'));
});

it('S2: rejects a defined helper outside the catalog subset', () => {
  customElements.define('ki-icon', class extends HTMLElement {});
  const catalog = {
    ...catalogData,
    components: { 'ki-number-input': catalogData.components['ki-number-input'] },
  };
  const surface = document.createElement('div');

  const result = renderUiSpec(
    { version: 1, root: { component: 'ki-icon', props: { name: 'plus' } } },
    { catalog, surface },
  );

  expect(result).toMatchObject({
    ok: false,
    diagnostics: [{ rule: 'unknown-component', path: 'root.component', value: 'ki-icon' }],
  });
  expect(surface.childElementCount).toBe(0);
});

it('S4: registering a filter bar preserves the glyphs offered without a declaration', async () => {
  const catalog = {
    ...catalogData,
    components: { 'ki-icon': catalogData.components['ki-icon'] },
  };
  const icon = (name: string) =>
    preflightUiSpec({ version: 1, root: { component: 'ki-icon', props: { name } } }, { catalog });

  await defineWithDependencies(['ki-filter-bar']);

  expect(icon('search').ok).toBe(true);
  expect(icon('x')).toMatchObject({
    ok: false,
    diagnostics: [{ rule: 'unavailable-icon', path: 'root.props.name', value: 'x' }],
  });
});

function documentedIconSelection(path: string): string[] {
  const guide = readFileSync(new URL(path, import.meta.url), 'utf8');
  const list = /selectSpecIcons\((\[[^\n]*\])\)/u.exec(guide)?.[1];
  return list === undefined ? [] : (JSON.parse(list) as string[]);
}

it('S3: the documented glyph selection excludes glyphs supplied by registration', async () => {
  const selection = documentedIconSelection('../../elements/README.md');
  const catalog = {
    ...catalogData,
    components: { 'ki-icon': catalogData.components['ki-icon'] },
  };
  const icon = (name: string) =>
    preflightUiSpec({ version: 1, root: { component: 'ki-icon', props: { name } } }, { catalog });

  await defineWithDependencies(['ki-filter-bar']);
  expect(icon('search').ok).toBe(true);

  expect(selection).toEqual(['minus']);
  selectSpecIcons(selection);

  expect(icon('search')).toMatchObject({
    ok: false,
    diagnostics: [{ rule: 'unavailable-icon', path: 'root.props.name', value: 'search' }],
  });
  expect(icon('minus').ok).toBe(true);
  expect(documentedIconSelection('../../elements/llms/register-a-catalog-subset.md')).toEqual(
    selection,
  );
});
