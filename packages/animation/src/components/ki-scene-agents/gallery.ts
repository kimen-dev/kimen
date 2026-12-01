import example from '../../../browser-tests/fixtures/references/agents/card/spec.json';

/** A paused scene with its narration and playback controls. */
export default {
  html: `<ki-scene-agents autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-agents>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    await customElements.whenDefined('ki-scene-agents');
    await wrapper.querySelector('ki-scene-agents')?.seek(3.4);
  },
};
