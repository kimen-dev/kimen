import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only visual harness.
import { mountGallery } from '../../elements/browser-tests/visual/harness.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only font fixture.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import gallery from '../src/components/ki-scene-process/gallery.js';

afterEach(() => {
  document.body.replaceChildren();
});

it('rejects gallery preparation that starts the playback clock', async () => {
  defineCustomElement();
  await expect(
    mountGallery(
      {
        ...gallery,
        async prepare(wrapper) {
          await wrapper.querySelector('ki-scene-process')?.goToStep(1);
        },
      },
      'onmars',
    ),
  ).rejects.toThrow(/playing during gallery capture/u);
});

it('waits for the player to rebuild the held frame after a late font load', async () => {
  defineCustomElement();
  const font = new FontFace('Delayed Gallery Face', `url(${fontUrl})`, { weight: '100 900' });
  let original: SVGTextElement | null | undefined;
  try {
    const wrapper = await mountGallery(
      {
        ...gallery,
        async prepare(root) {
          await gallery.prepare(root);
          const scene = root.querySelector('ki-scene-process');
          original = scene?.shadowRoot?.querySelector('svg[part="stage"] text');
          if (!scene || !original) throw new Error('Missing opening stage');
          requestAnimationFrame(() => {
            scene.style.setProperty('--ki-scene-font-body', '"Delayed Gallery Face", monospace');
            document.fonts.add(font);
            void font.load();
          });
        },
      },
      'onmars',
    );
    const scene = wrapper.querySelector('ki-scene-process');
    const rendered = scene?.shadowRoot?.querySelector('svg[part="stage"] text');
    expect(font.status).toBe('loaded');
    expect(original?.isConnected).toBe(false);
    expect(rendered).toBeDefined();
    expect(rendered?.textContent).toBe(original?.textContent);
    expect(scene?.shadowRoot?.querySelector<HTMLInputElement>('[part="timeline"]')?.value).toBe(
      '4.5',
    );
  } finally {
    document.fonts.delete(font);
  }
});
