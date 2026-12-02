import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface CutawayData {
  readonly outside: string;
  readonly face: string;
  readonly inner: readonly string[];
  readonly side: string;
}

const text = { kind: 'text', min: 1, max: 60, nonblank: true } as const;
const required = { ...text, required: true } as const;
const panelIds = ['sr', 'bt', 'sl', 'in0', 'in1'] as const;
const titleIds = ['srt', 'btt', 'slt', 'inner0', 'inner1'] as const;

export const definition: SceneDefinition<CutawayData> = {
  descriptor: {
    id: 'cutaway',
    name: 'Cutaway',
    family: 'things-and-quantities',
    question: 'What is inside, under the surface?',
    use: 'To open an object and reveal its hidden wrappers and innermost value.',
    avoid: 'For visible parts (Anatomy) or layers that carry a request (Stack).',
    fields: {
      outside: { ...required, target: { pattern: 'tag', slot: 'text' } },
      face: { ...required, target: { pattern: 'facet', slot: 'text' } },
      inner: { kind: 'list', min: 2, max: 6, required: true, item: text },
      side: { ...required, target: { pattern: 'st', slot: 'label' } },
    },
    parts: ['tag', 'facet', 'face', 'shell', 'slv', 'st', ...panelIds, ...titleIds].map(
      (pattern) => ({ pattern }),
    ),
    schedule: {
      profile: {
        duration: 9,
        steps: [
          [0, 'From outside, a button: Save.'],
          [2.2, 'Cut the casing open and what you cannot see appears.'],
          [4.4, 'The shadow root keeps its styles apart from the page.'],
          [6.4, 'The slot takes your text, and part lets you style it from outside.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.text({
      id: 'tag',
      x: 320,
      y: 44,
      text: data.outside,
      width: 420,
      weight: 450,
      size: 16,
      family: 'mono',
      ink: 'ink-muted',
      hidden: true,
    });
    const reveal: string[] = [];
    const nested = data.inner.length > 4;
    const panels = nested
      ? [
          [176, 62, 288, 238, 16],
          [204, 102, 232, 120, 12],
          [220, 126, 200, 89, 10],
          [236, 148, 168, 63, 10],
          [252, 170, 136, 37, 10],
        ]
      : [
          [176, 62, 288, 238, 16],
          [204, 102, 232, 120, 12],
          [244, 142, 152, 58, 10],
        ];
    const wrappers = data.inner.slice(0, -1);
    wrappers.forEach((label, index) => {
      const panel = panelIds[index];
      const title = titleIds[index];
      const [x = 176, y = 62, width = 288, height = 238, radius = 16] = panels[index] ?? [];
      if (!panel || !title) return;
      const centered = index >= 2 && !nested;
      stage.box({
        id: panel,
        x,
        y,
        width,
        height,
        radius,
        hidden: true,
        fill: index === 0 ? 'node-muted' : index % 2 ? 'node' : 'surface',
      });
      stage.text({
        id: title,
        x: centered ? 320 : x + (index === 0 ? 18 : 16),
        y: y + (index === 0 ? 24 : nested ? 16 : index === 1 ? 22 : 20),
        text: label,
        ...(captureTextLayout ? { sourcePath: `data.inner[${String(index)}]` } : {}),
        width: width - 32,
        height: 15,
        size: nested ? 11 : index === 0 ? 13 : 12,
        family: 'mono',
        weight: 450,
        anchor: centered ? 'middle' : 'start',
        ink: 'ink-muted',
        hidden: true,
      });
      reveal.push(panel, title);
    });
    const innerWidth = panels[wrappers.length - 1]?.[2] ?? 152;
    stage.text({
      id: 'slv',
      x: 320,
      y: nested ? 202 : 188,
      text: data.inner.at(-1) ?? '',
      ...(captureTextLayout ? { sourcePath: `data.inner[${String(data.inner.length - 1)}]` } : {}),
      width: innerWidth - 24,
      height: 18,
      size: nested ? 13 : 16,
      weight: 600,
      hidden: true,
    });
    stage.box({
      id: 'st',
      x: 204,
      y: 236,
      width: 110,
      height: 44,
      label: data.side,
      radius: 10,
      labelSize: 13,
      labelFamily: 'mono',
      hidden: true,
    });
    stage.box({ id: 'shell', x: 176, y: 62, width: 288, height: 238, radius: 16 });
    stage.custom(
      'face',
      (document) => {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        for (const [name, value] of Object.entries({ x: 230, y: 155, width: 180, height: 52 })) {
          rect.setAttribute(name, String(value));
        }
        rect.style.setProperty('rx', 'calc(var(--ki-scene-radius-mark, var(--ki-radius-xs)) * 3)');
        rect.style.fill = 'var(--_scene-mark)';
        return rect;
      },
      {},
      () => undefined,
    );
    stage.text({
      id: 'facet',
      x: 320,
      y: 187,
      text: data.face,
      width: 158,
      height: 20,
      size: 17,
      weight: 600,
      ink: 'on-ink',
    });
    stage.appear(0.2, 'tag', { rise: 0 });
    stage.fade(2.3, ['face', 'facet'], 0, { duration: 0.5 });
    stage.fade(2.3, 'shell', 0.08, { duration: 0.9 });
    stage.appear(2.6, [...reveal, 'slv', 'st'], { stagger: 0.1, rise: 0 });
    stage.highlight(4.5, ['sr', 'st']);
    stage.unhl(6.4, ['sr', 'st']);
    stage.highlight(6.5, panelIds[wrappers.length - 1] ?? 'sr');
    if (wrappers.length > 2) stage.highlight(7.6, panelIds[wrappers.length - 2] ?? 'bt');
  },
};
