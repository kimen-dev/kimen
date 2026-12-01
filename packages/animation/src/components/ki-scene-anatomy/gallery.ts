import input from '../../../browser-tests/fixtures/references/anatomy/http-request/spec.json';

const example = JSON.stringify(input).replace(/</gu, '\\u003c');

export default {
  html: `<ki-scene-anatomy autoplay="false" motion="reduced">
    <script type="application/json">${example}</script>
  </ki-scene-anatomy>
  <ki-scene-anatomy data-detail autoplay="false" motion="reduced"
    style="--ki-scene-accent: var(--ki-outline-info-high-em)">
    <script type="application/json">${example}</script>
  </ki-scene-anatomy>`,
  width: 688,
  async prepare(root: HTMLElement): Promise<void> {
    const detail = root.querySelector<HTMLElement & { seek(seconds: number): Promise<void> }>(
      '[data-detail]',
    );
    await detail?.seek(5.399);
  },
};
