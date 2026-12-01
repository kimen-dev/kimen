/** Authored example shared by the held states and documentation story. */
export const example = {
  type: 'agent-loop' as const,
  data: {
    ask: "What's the weather in Madrid tomorrow?",
    model: 'Model',
    tool: 'Tool',
    callTitle: 'Tool call',
    call: 'weather("Madrid", "tomorrow")',
    resultTitle: 'Result',
    result: '{ "max":  18, "sky":  "clear" }',
    answer: 'Tomorrow, 18 °C and clear in Madrid.',
    verbs: ['calls', 'returns'],
    note: 'Example',
  },
  say: [
    'You ask the agent for something.',
    'The model decides it needs a fact and calls a tool.',
    'The tool returns the result...',
    '...and the model answers with it.',
  ],
};

interface GalleryScene extends HTMLElement {
  seek(seconds: number): Promise<void>;
}

const held = `<ki-scene-agent-loop autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(example)}</script></ki-scene-agent-loop>`;

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-md)">${held}${held}</div>`,
  width: 640,
  async prepare(root: HTMLElement): Promise<void> {
    const scenes = root.querySelectorAll<GalleryScene>('ki-scene-agent-loop');
    const final = scenes[1];
    if (final) {
      await final.seek(8.6);
    }
  },
};
