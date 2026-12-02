import input from '../../../browser-tests/fixtures/references/stack/five-layers/spec.json';

const example = JSON.stringify(input).replace(/</gu, '\\u003c');

export default {
  html: `<ki-scene-stack autoplay="false" motion="reduced">
    <script type="application/json">${example}</script>
  </ki-scene-stack>
  <ki-scene-stack data-detail autoplay="false" motion="reduced"
    style="--ki-scene-accent: var(--ki-outline-info-high-em)">
    <script type="application/json">${example}</script>
  </ki-scene-stack>`,
  width: 688,
  async prepare(root: HTMLElement): Promise<void> {
    const detail = root.querySelector<HTMLElement & { seek(seconds: number): Promise<void> }>(
      '[data-detail]',
    );
    await detail?.seek(6.999);
  },
};
