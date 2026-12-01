import input from '../../../browser-tests/fixtures/references/timeline/five-events/spec.json';

const example = `<ki-scene-timeline autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(input)}</script></ki-scene-timeline>`;

export default {
  html: example + example,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-timeline')[1];
    if (!scene) throw new Error('Missing completed scene');
    await scene.seek(Number.MAX_SAFE_INTEGER);
  },
};
