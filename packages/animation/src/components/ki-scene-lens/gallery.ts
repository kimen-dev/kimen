import input from '../../../browser-tests/fixtures/references/lens/request-field/spec.json';

const example = JSON.stringify(input).replace(/</gu, '\\u003c');

export default {
  html: `<ki-scene-lens autoplay="false" motion="reduced">
    <script type="application/json">${example}</script>
  </ki-scene-lens>
  <ki-scene-lens data-detail autoplay="false" motion="reduced"
    style="--ki-scene-accent: var(--ki-outline-info-high-em)">
    <script type="application/json">${example}</script>
  </ki-scene-lens>`,
  width: 688,
  async prepare(root: HTMLElement): Promise<void> {
    const detail = root.querySelector<HTMLElement & { seek(seconds: number): Promise<void> }>(
      '[data-detail]',
    );
    await detail?.seek(8.6);
  },
};
