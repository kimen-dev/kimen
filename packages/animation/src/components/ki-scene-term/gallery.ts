import spec from '../../../browser-tests/fixtures/references/term/three-examples/spec.json';

const held = `<ki-scene-term autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-term>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">${held}${held}</div>`,
  width: 900,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-term')[1];
    await scene?.seek(Number.MAX_SAFE_INTEGER);
  },
};
