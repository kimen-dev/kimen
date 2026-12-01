import input from '../../../browser-tests/fixtures/references/waterfall/six-bars/spec.json';

const example = `<ki-scene-waterfall autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(input)}</script></ki-scene-waterfall>`;

export default {
  html: example + example,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-waterfall')[1];
    if (!scene) throw new Error('Missing completed scene');
    await scene.seek(Number.MAX_SAFE_INTEGER);
  },
};
