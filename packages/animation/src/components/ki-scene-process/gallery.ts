/** Deterministic held states for quality and documentation fixtures. */
const spec = {
  type: 'process',
  data: {
    items: [
      { label: 'Code', note: 'Author changes' },
      { label: 'Build', note: 'Compile assets' },
      { label: 'Test', note: 'Verify behavior' },
      { label: 'Release', note: 'Publish output' },
    ],
  },
  say: [
    'The process starts with code.',
    'Compile the changes.',
    'Verify the behavior.',
    'Publish the result.',
    'The process is complete.',
  ],
};

export default {
  html: `<ki-scene-process autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-process>`,
  async prepare(root: HTMLElement): Promise<void> {
    await root.querySelector('ki-scene-process')?.seek(4.5);
  },
  width: 640,
};
