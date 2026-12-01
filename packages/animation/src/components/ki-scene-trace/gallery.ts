/** Authored example shared by the held states and documentation story. */
export const example = {
  type: 'trace' as const,
  data: {
    code: [
      'let total = 0',
      'for (const p of [5, 10, 20]) {',
      '  total += p',
      '}',
      'console.log(total)',
    ],
    varsTitle: 'Variables',
    vars: ['total', 'p'],
    outTitle: 'Output',
    output: '35',
    snapshots: [
      {
        line: 0,
        values: ['0', ''],
      },
      {
        line: 2,
        values: ['5', '5'],
      },
      {
        line: 2,
        values: ['15', '10'],
      },
      {
        line: 2,
        values: ['35', '20'],
      },
    ],
  },
  say: [
    'It starts: total is 0.',
    'First pass: p is 5 and total becomes 5.',
    'Second: p is 10 and total, 15.',
    'Third: p is 20 and total, 35.',
    'It leaves the loop and prints 35.',
  ],
};

interface GalleryScene extends HTMLElement {
  seek(seconds: number): Promise<void>;
}

const held = `<ki-scene-trace autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-trace>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-md)">${held}${held}</div>`,
  width: 640,
  async prepare(root: HTMLElement): Promise<void> {
    const scenes = root.querySelectorAll<GalleryScene>('ki-scene-trace');
    const final = scenes[1];
    if (final) {
      await final.seek(9.8);
    }
  },
};
