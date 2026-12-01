import example from '../../../browser-tests/fixtures/references/what-if/card/spec.json';

const spec = JSON.stringify(example);
const scene = (state: string) =>
  `<ki-scene-what-if data-state="${state}" autoplay="false" motion="reduced"><script type="application/json">${spec}</script></ki-scene-what-if>`;

export default {
  html: `<style>ki-scene-what-if[data-state="closing"]::part(ll2) { --ki-scene-ink: var(--ki-text-info-high-em); --ki-scene-ink-muted: var(--ki-text-info-high-em); }</style>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">
      ${scene('opening')}${scene('closing')}
    </div>`,
  width: 864,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const closing = wrapper.querySelector<HTMLElement & { goToStep(index: number): Promise<void> }>(
      '[data-state="closing"]',
    );
    await closing?.goToStep(example.say.length - 1);
  },
};
