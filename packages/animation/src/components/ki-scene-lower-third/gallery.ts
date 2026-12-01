import example from '../../../browser-tests/fixtures/references/lower-third/card/spec.json';

/** A paused scene with its narration and playback controls. */
export default {
  html: `<ki-scene-lower-third autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-lower-third>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    await customElements.whenDefined('ki-scene-lower-third');
    await wrapper.querySelector('ki-scene-lower-third')?.seek(3.2);
  },
};
