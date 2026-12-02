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

export const narrowTitle = 'الإصدار'.repeat(28);
export const narrowSceneLabel = 'المشهد'.repeat(15) + '{scene}/{total}';

const script = (spec: typeof example) =>
  `<script type="application/json">${JSON.stringify(spec)}</script>`;
const markup = (motion: 'reduced' | 'storyboard', spec: typeof example) =>
  `<ki-explainer autoplay="false" motion="${motion}">${script(spec)}</ki-explainer>`;
const narrow = `<div dir="rtl" style="inline-size: 240px; max-inline-size: 100%">
  <ki-explainer autoplay="false" controls="false" motion="reduced" scene-label="${narrowSceneLabel}">
    ${script({ ...example, title: narrowTitle, locale: 'ar' })}
  </ki-explainer>
</div>`;

export default {
  html:
    markup('reduced', example) +
    markup('storyboard', {
      ...example,
      title: 'Build storyboard',
      scenes: example.scenes.slice(0, 1),
    }) +
    narrow,
  width: 420,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const player = wrapper.querySelector('ki-explainer');
    if (!player) throw new Error('Missing explainer fixture');
    await player.seek(8);
  },
};
