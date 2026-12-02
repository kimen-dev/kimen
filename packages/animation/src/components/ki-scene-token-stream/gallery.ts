/** Authored example shared by the held states and documentation story. */
export const example = {
  type: 'token-stream' as const,
  data: {
    prompt: 'The sky is',
    picked: [' blue', '.'],
    first: [
      {
        token: ' blue',
        p: '62%',
      },
      {
        token: 'gray',
        p: '18%',
      },
      {
        token: 'clear',
        p: '9%',
      },
      {
        token: 'cloudless',
        p: '6%',
      },
    ],
    second: [
      {
        token: '.',
        p: '41%',
      },
      {
        token: ', ',
        p: '27%',
      },
      {
        token: 'and',
        p: '18%',
      },
      {
        token: 'today',
        p: '7%',
      },
    ],
    title: 'Next token',
    note: 'Sample values',
  },
  say: [
    'The model does not write sentences: it picks the next token.',
    'It works out the probability of each candidate...',
    '...picks one and adds it to the text.',
    'And repeats with the new text.',
  ],
};

interface GalleryScene extends HTMLElement {
  seek(seconds: number): Promise<void>;
}

const held = `<ki-scene-token-stream autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-token-stream>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-md)">${held}${held}</div>`,
  width: 640,
  async prepare(root: HTMLElement): Promise<void> {
    const scenes = root.querySelectorAll<GalleryScene>('ki-scene-token-stream');
    const final = scenes[1];
    if (final) {
      await final.seek(8.6);
    }
  },
};
