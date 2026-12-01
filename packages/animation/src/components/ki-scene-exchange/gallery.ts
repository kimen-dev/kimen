import input from '../../../browser-tests/fixtures/references/exchange/three-messages/spec.json';

const tag = 'ki-scene-exchange';
const spec = JSON.stringify(input);
const scene = (state: string) =>
  `<${tag} data-state="${state}" autoplay="false" motion="reduced" controls="false"><script type="application/json">${spec}</script></${tag}>`;

export default {
  html: `<style>${tag}[data-state="branded"]::part(a0) { --ki-scene-node: var(--ki-surface-info-tint); }</style>
    ${scene('opening')}${scene('branded')}`,
  width: 548,
  async prepare(root: HTMLElement): Promise<void> {
    const opening = root.querySelector(tag);
    const branded = root.querySelector<NonNullable<typeof opening>>(`${tag}[data-state="branded"]`);
    await opening?.seek(2.199);
    await branded?.seek(8.8);
  },
};
