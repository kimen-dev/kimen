import spec from '../../../browser-tests/fixtures/references/checklist/four-items/spec.json';

const held = `<ki-scene-checklist autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-checklist>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">${held}${held}</div>`,
  width: 900,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-checklist')[1];
    await scene?.goToStep(spec.say.length - 1);
  },
};
