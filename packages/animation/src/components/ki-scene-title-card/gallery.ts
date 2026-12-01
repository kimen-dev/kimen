import example from '../../../browser-tests/fixtures/references/title-card/card/spec.json';

/** A paused scene with its narration and playback controls. */
export default {
  html: `<ki-scene-title-card autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-title-card>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    await customElements.whenDefined('ki-scene-title-card');
    await wrapper.querySelector('ki-scene-title-card')?.seek(3.6);
  },
};
