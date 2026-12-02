import spec from '../../../browser-tests/fixtures/references/analogy/three-pairs/spec.json';

const held = `<ki-scene-analogy autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-analogy>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">${held}${held}</div>`,
  width: 900,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-analogy')[1];
    await scene?.goToStep(spec.say.length - 1);
  },
};
