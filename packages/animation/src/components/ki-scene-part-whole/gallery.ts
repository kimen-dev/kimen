import input from '../../../browser-tests/fixtures/references/part-whole/four-parts/spec.json';

const example = `<ki-scene-part-whole autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(input)}</script></ki-scene-part-whole>`;

export default {
  html: example + example,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-part-whole')[1];
    if (!scene) throw new Error('Missing completed scene');
    await scene.seek(Number.MAX_SAFE_INTEGER);
  },
};
