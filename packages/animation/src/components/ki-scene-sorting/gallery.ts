/** Authored example shared by the held states and documentation story. */
export const example = {
  type: 'sorting' as const,
  data: {
    values: ['5', '2', '7', '3', '6', '1', '4'],
  },
  say: [
    'Seven values, out of order.',
    'It finds the smallest and puts it first.',
    'It repeats with the rest: find, compare, swap.',
    'What is already in place changes state.',
    'Sorted.',
  ],
};

interface GalleryScene extends HTMLElement {
  seek(seconds: number): Promise<void>;
}

const held = `<ki-scene-sorting autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-sorting>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-md)">${held}${held}</div>`,
  width: 640,
  async prepare(root: HTMLElement): Promise<void> {
    const scenes = root.querySelectorAll<GalleryScene>('ki-scene-sorting');
    const final = scenes[1];
    if (final) {
      await final.seek(9.4);
    }
  },
};
