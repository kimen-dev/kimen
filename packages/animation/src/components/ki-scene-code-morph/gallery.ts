/** Authored example shared by the held states and documentation story. */
export const example = {
  type: 'code-morph' as const,
  data: {
    before: 'Before',
    after: 'After',
    tokens: ['function finalPrice(p) {', 'return p *', '1.21', ';', '}'],
    added: ['const VAT =', ';', 'VAT'],
  },
  say: [
    'Before: the 1.21 is hidden inside the function.',
    'What is shared moves to its new place...',
    '...and the new part comes in: a named constant.',
    'Same result, easier to read and to change.',
  ],
};

interface GalleryScene extends HTMLElement {
  seek(seconds: number): Promise<void>;
}

const held = `<ki-scene-code-morph autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-code-morph>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-md)">${held}${held}</div>`,
  width: 640,
  async prepare(root: HTMLElement): Promise<void> {
    const scenes = root.querySelectorAll<GalleryScene>('ki-scene-code-morph');
    const final = scenes[1];
    if (final) {
      await final.seek(8.6);
    }
  },
};
