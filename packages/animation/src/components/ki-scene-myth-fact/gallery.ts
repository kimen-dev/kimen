import spec from '../../../browser-tests/fixtures/references/myth-fact/two-lines/spec.json';
import { sceneSchedule } from '../../contracts/scene-definition.js';
import { definition } from '../../scenes/myth-fact.js';

const held = `<ki-scene-myth-fact autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-myth-fact>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">${held}${held}</div>`,
  width: 900,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const closing = wrapper.querySelectorAll('ki-scene-myth-fact')[1];
    await closing?.seek(sceneSchedule(definition.descriptor, spec.data).duration);
  },
};
