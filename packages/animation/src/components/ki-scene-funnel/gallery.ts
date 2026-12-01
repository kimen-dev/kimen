import input from '../../../browser-tests/fixtures/references/funnel/four-stages/spec.json';

const tag = 'ki-scene-funnel';
const spec = JSON.stringify(input);
const scene = (state: string) =>
  `<${tag} data-state="${state}" autoplay="false" motion="reduced" controls="false"><script type="application/json">${spec}</script></${tag}>`;

export default {
  html: `<style>${tag}[data-state="branded"]::part(b0) { --ki-scene-mark: var(--ki-outline-primary-high-em); }</style>
    ${scene('opening')}${scene('branded')}`,
  width: 548,
  async prepare(root: HTMLElement): Promise<void> {
    const opening = root.querySelector(tag);
    const branded = root.querySelector<NonNullable<typeof opening>>(`${tag}[data-state="branded"]`);
    await opening?.seek(1.799);
    await branded?.seek(9.2);
  },
};
