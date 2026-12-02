import spec from '../../../browser-tests/fixtures/references/question-answer/two-lines/spec.json';

const held = `<ki-scene-question-answer autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-question-answer>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">${held}${held}</div>`,
  width: 900,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scene = wrapper.querySelectorAll('ki-scene-question-answer')[1];
    await scene?.seek(Number.MAX_SAFE_INTEGER);
  },
};
