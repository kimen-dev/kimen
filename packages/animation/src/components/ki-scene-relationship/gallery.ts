import example from '../../../tests/fixtures/quantities/relationship.json';

const times = [2.599, 4.599, 6.799, 9.2];

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-lg)">
    ${times
      .map(
        (_, index) => `<ki-scene-relationship autoplay="false" motion="reduced" controls="false"
      ${index === times.length - 1 ? 'style="--ki-scene-accent: var(--ki-outline-info-high-em); --ki-scene-accent-text: var(--ki-text-info-high-em)"' : ''}>
      <script type="application/json">${JSON.stringify(example)}</script></ki-scene-relationship>`,
      )
      .join('')}
  </div>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const scenes = wrapper.querySelectorAll<HTMLElement & { seek(time: number): Promise<void> }>(
      'ki-scene-relationship',
    );
    if (scenes.length !== times.length) throw new Error('Missing gallery scene');
    await Promise.all(times.map((time, index) => scenes.item(index).seek(time)));
  },
};
