import { expect, it } from 'vitest';
import { defineCustomElements, observeRoot } from '../loader/index.js';

import { caption, changed, input } from './fixture.js';

it('registers a scene inserted after observing an application-owned root', async () => {
  const app = document.createElement('div');
  document.body.append(app);
  try {
    await defineCustomElements();
    const root = app.attachShadow({ mode: 'open' });
    await observeRoot(root);
    const scene = document.createElement('ki-scene-process');
    Object.assign(scene, { spec: JSON.stringify(input), autoplay: false });
    root.append(scene);
    await customElements.whenDefined('ki-scene-process');
    await changed(() => caption(scene) === 'Code is ready');
    expect(scene.shadowRoot?.querySelectorAll('[part="b0"]')).toHaveLength(1);
  } finally {
    app.remove();
  }
});
