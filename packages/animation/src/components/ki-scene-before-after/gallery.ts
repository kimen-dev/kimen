import type { Components } from '../../components.js';
import spec from '../../../browser-tests/fixtures/references/before-after/two-states/spec.json';

const example = `<ki-scene-before-after autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-before-after>`;

/** Opening and final states for the quality and documentation fixtures. */
export default {
  html: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:var(--ki-layout-spacing-lg)">
    ${example}
    ${example.replace('autoplay="false"', 'autoplay="false" controls="false"')}
  </div>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scenes = wrapper.querySelectorAll<HTMLElement & Components.KiSceneBeforeAfter>(
      'ki-scene-before-after',
    );
    await scenes[1]?.seek(7.8);
  },
};
