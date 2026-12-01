import example from '../../../browser-tests/fixtures/references/ui-walkthrough/card/spec.json';

/** A paused scene with its narration and playback controls. */
export default {
  html: `<ki-scene-ui-walkthrough autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-ui-walkthrough>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    await customElements.whenDefined('ki-scene-ui-walkthrough');
    await wrapper.querySelector('ki-scene-ui-walkthrough')?.seek(6.2);
  },
};
