import example from '../../../browser-tests/fixtures/references/tree/card/spec.json';

const spec = JSON.stringify(example);
const scene = (state: string) =>
  `<ki-scene-tree data-state="${state}" autoplay="false" motion="reduced"><script type="application/json">${spec}</script></ki-scene-tree>`;

export default {
  html: `<style>ki-scene-tree[data-state="closing"]::part(html) { --ki-scene-ink: var(--ki-text-info-high-em); --ki-scene-ink-muted: var(--ki-text-info-high-em); }</style>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">
      ${scene('opening')}${scene('closing')}
    </div>`,
  width: 864,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const closing = wrapper.querySelectorAll('ki-scene-tree')[1];
    await closing?.seek(Number.MAX_SAFE_INTEGER);
  },
};
