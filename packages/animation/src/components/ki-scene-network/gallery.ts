import example from '../../../browser-tests/fixtures/references/network/card/spec.json';
import { sceneSchedule } from '../../contracts/scene-definition.js';
import { definition } from '../../scenes/network.js';

const spec = JSON.stringify(example);
const scene = (state: string) =>
  `<ki-scene-network data-state="${state}" autoplay="false" motion="reduced"><script type="application/json">${spec}</script></ki-scene-network>`;

export default {
  html: `<style>ki-scene-network[data-state="closing"]::part(g) { --ki-scene-ink: var(--ki-text-info-high-em); --ki-scene-ink-muted: var(--ki-text-info-high-em); }</style>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">
      ${scene('opening')}${scene('closing')}
    </div>`,
  width: 864,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const closing = wrapper.querySelectorAll('ki-scene-network')[1];
    await closing?.seek(sceneSchedule(definition.descriptor, example.data).duration);
  },
};
