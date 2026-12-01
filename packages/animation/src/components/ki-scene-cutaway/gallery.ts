import input from '../../../browser-tests/fixtures/references/cutaway/four-entries/spec.json';

const example = JSON.stringify(input).replace(/</gu, '\\u003c');

export default {
  html: `<ki-scene-cutaway autoplay="false" motion="reduced">
    <script type="application/json">${example}</script>
  </ki-scene-cutaway>
  <ki-scene-cutaway data-detail autoplay="false" motion="reduced"
    style="--ki-scene-accent: var(--ki-outline-info-high-em)">
    <script type="application/json">${example}</script>
  </ki-scene-cutaway>`,
  width: 688,
  async prepare(root: HTMLElement): Promise<void> {
    const detail = root.querySelector<HTMLElement & { seek(seconds: number): Promise<void> }>(
      '[data-detail]',
    );
    await detail?.seek(4.399);
  },
};
