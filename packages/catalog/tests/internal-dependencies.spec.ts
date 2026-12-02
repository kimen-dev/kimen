// @spec:304-elements-internal-dependencies
import { expect, it } from 'vitest';

import { catalogData, renderUiSpec } from '../src/index.js';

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
