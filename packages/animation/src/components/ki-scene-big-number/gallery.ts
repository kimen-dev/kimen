import example from '../../../tests/fixtures/quantities/big-number.json';

const times = [1.599, 4.199, 6.799, 8.8];

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">
    ${times
      .map(
        (_, index) => `<ki-scene-big-number autoplay="false" motion="reduced" controls="false"
      ${index === times.length - 1 ? 'style="--ki-scene-accent: var(--ki-outline-info-high-em); --ki-scene-accent-text: var(--ki-text-info-high-em)"' : ''}>
      <script type="application/json">${JSON.stringify(example)}</script></ki-scene-big-number>`,
      )
      .join('')}
  </div>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scenes = wrapper.querySelectorAll<HTMLElement & { seek(time: number): Promise<void> }>(
      'ki-scene-big-number',
    );
    if (scenes.length !== times.length) throw new Error('Missing gallery scene');
    await Promise.all(times.map((time, index) => scenes.item(index).seek(time)));
  },
};
