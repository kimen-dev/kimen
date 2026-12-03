// @spec:301-catalog-host-options
import { expect, it } from 'vitest';
import { renderUiSpec } from '../src/index.js';

it('S7 keeps the mounted card when a closed render rejects a nested native paragraph', () => {
  const surface = document.createElement('section');
  document.body.append(surface);
  try {
    const options = { closedTree: true, surface };
    const accepted = {
      root: { component: 'ki-card', slots: { '': ['Original card'] } },
      version: 1,
    };
    expect(renderUiSpec(accepted, options)).toEqual({ diagnostics: [], ok: true });
    const mounted = surface.firstElementChild;
    const rejected = {
      root: {
        component: 'ki-card',
        slots: { '': [{ component: 'p', slots: { '': ['New paragraph'] } }] },
      },
      version: 1,
    };
    expect(renderUiSpec(rejected, options)).toMatchObject({
      diagnostics: [{ path: 'root.slots.[0].component', rule: 'native-primitive-not-allowed' }],
      ok: false,
    });
    expect(surface.firstElementChild).toBe(mounted);
    expect(surface.textContent).toBe('Original card');
    expect(surface.querySelector('p')).toBeNull();
  } finally {
    surface.remove();
  }
});
