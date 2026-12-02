import input from '../../../browser-tests/fixtures/references/exponential/six-days/spec.json';

const example = `<ki-scene-exponential autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(input)}</script></ki-scene-exponential>`;

export default {
  html: example + example,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-exponential')[1];
    if (!scene) throw new Error('Missing completed scene');
    await scene.seek(Number.MAX_SAFE_INTEGER);
  },
};
