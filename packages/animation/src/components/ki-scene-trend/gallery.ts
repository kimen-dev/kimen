import input from '../../../browser-tests/fixtures/references/trend/launch/spec.json';

const example = `<ki-scene-trend autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(input)}</script></ki-scene-trend>`;

export default {
  html: example + example,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-trend')[1];
    if (!scene) throw new Error('Missing completed scene');
    await scene.seek(Number.MAX_SAFE_INTEGER);
  },
};
