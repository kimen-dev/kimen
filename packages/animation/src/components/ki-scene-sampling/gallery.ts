import example from '../../../browser-tests/fixtures/references/sampling/card/spec.json';

/** A paused scene with its narration and playback controls. */
export default {
  html: `<ki-scene-sampling autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-sampling>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    await customElements.whenDefined('ki-scene-sampling');
    await wrapper.querySelector('ki-scene-sampling')?.seek(7.6);
  },
};
