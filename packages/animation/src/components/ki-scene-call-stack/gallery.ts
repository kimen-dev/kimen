/** Authored example shared by the held states and documentation story. */
export const example = {
  type: 'call-stack' as const,
  data: {
    code: [
      'function factorial(n) {',
      '  if (n === 1) return 1',
      '  return n * factorial(n - 1)',
      '}',
    ],
    frames: ['main()', 'factorial(3)', 'factorial(2)', 'factorial(1)'],
    stackTitle: 'Call stack',
    returns: ['1', '2', '6'],
    result: 'main gets 6',
  },
  say: [
    'main calls factorial(3): a frame is pushed.',
    'factorial(3) needs factorial(2), which needs factorial(1).',
    'factorial(1) is the base case: it returns 1.',
    'Each return pops a frame and multiplies: 2, then 6.',
  ],
};

interface GalleryScene extends HTMLElement {
  seek(seconds: number): Promise<void>;
}

const held = `<ki-scene-call-stack autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-call-stack>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-md)">${held}${held}</div>`,
  width: 640,
  async prepare(root: HTMLElement): Promise<void> {
    const scenes = root.querySelectorAll<GalleryScene>('ki-scene-call-stack');
    const final = scenes[1];
    if (final) {
      await final.seek(9);
    }
  },
};
