import spec from '../../../browser-tests/fixtures/references/key-phrase/phrase/spec.json';

const held = `<ki-scene-key-phrase autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-key-phrase>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">${held}${held}</div>`,
  width: 900,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-key-phrase')[1];
    await scene?.goToStep(spec.say.length - 1);
  },
};
