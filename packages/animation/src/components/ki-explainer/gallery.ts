const process = (a: string, b: string, say: string[]) => ({
  type: 'process',
  data: { items: [{ label: a }, { label: b }] },
  say,
});

export const example = {
  title: 'From code to release',
  locale: 'en',
  frame: { aspect: '16:9', fps: 30 },
  scenes: [
    process('Code', 'Build', ['Write the change.', 'Compile the output.', 'The build is ready.']),
    {
      ...process('Review', 'Release', [
        'Review the change.',
        'Publish the build.',
        'The release is live.',
      ]),
      transition: 'fade',
    },
  ],
};

const markup = (motion: 'reduced' | 'storyboard', scenes = example.scenes) =>
  `<ki-explainer autoplay="false" motion="${motion}"><script type="application/json">${JSON.stringify({ ...example, scenes })}</script></ki-explainer>`;

export default {
  html: markup('reduced') + markup('storyboard', example.scenes.slice(0, 1)),
  width: 420,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const player = wrapper.querySelector('ki-explainer');
    if (!player) throw new Error('Missing explainer fixture');
    await player.seek(8);
  },
};
