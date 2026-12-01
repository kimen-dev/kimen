import type { SceneField } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface BeforeAfterData {
  readonly before: string;
  readonly after: string;
  readonly subject: string;
}

const text = (pattern: string, slot: 'label' | 'text'): SceneField => ({
  kind: 'text',
  required: true,
  min: 1,
  max: 60,
  nonblank: true,
  target: { pattern, slot },
});
const lines = [160, 148, 156, 118, 160, 96];

export const definition: SceneDefinition<BeforeAfterData> = {
  descriptor: {
    id: 'before-after',
    name: 'Before and after',
    family: 'compare-and-compose',
    question: 'What changed?',
    use: 'To isolate the change to one subject between two states.',
    avoid: 'Use versus for different subjects or trend for changes over several moments.',
    fields: {
      before: text('ta', 'label'),
      after: text('tb', 'label'),
      subject: text('bt', 'text'),
    },
    parts: [
      { pattern: 'ta' },
      { pattern: 'tb' },
      { pattern: 'bt' },
      { pattern: 'ph' },
      { pattern: 'tt' },
      { pattern: 'btn' },
      ...lines.map((_, index) => ({ pattern: `l${String(index)}` })),
    ],
    schedule: {
      profile: {
        duration: 7.8,
        steps: [
          [0, 'Before, the main button sits at the bottom, small.'],
          [2.4, 'After, it moves up, grows and is the first thing you see.'],
          [5.2, 'The same layout frames the change.'],
        ],
      },
    },
  },
  build(stage, data) {
    const badge = {
      x: 40,
      y: 30,
      width: 96,
      height: 34,
      size: 14,
      fill: 'node-muted',
      hidden: true,
    } as const;
    stage.box({ ...badge, id: 'ta', label: data.before });
    stage.box({ ...badge, id: 'tb', label: data.after });
    stage.box({ id: 'ph', x: 220, y: 24, width: 200, height: 312, radius: 22, hidden: true });
    stage.rect({ id: 'tt', x: 240, y: 52, width: 116, height: 12, markRadius: 1.5, hidden: true });
    const blocks = lines.map((width, index) => {
      const id = `l${String(index)}`;
      stage.rect({
        id,
        x: 240,
        y: 84 + index * 22,
        width,
        height: 8,
        markRadius: 1,
        decorative: true,
        hidden: true,
      });
      return id;
    });
    stage.rect({ id: 'btn', x: 240, y: 286, width: 72, height: 28, markRadius: 2, hidden: true });
    stage.text({
      id: 'bt',
      x: 276,
      y: 305,
      text: data.subject,
      size: 13,
      weight: 500,
      width: 62,
      ink: 'on-ink',
      hidden: true,
    });
    stage.appear(0.2, ['ta', 'ph']);
    stage.appear(0.4, ['tt', ...blocks, 'btn', 'bt'], { stagger: 0.04, rise: 0 });
    stage.exit(2.5, 'ta', { duration: 0.25 });
    stage.appear(2.6, 'tb', { rise: 0 });
    stage.highlight(2.6, 'tb');
    stage.move(2.6, blocks, { x: 0, y: 58, duration: 0.9, stagger: 0.03 });
    stage.morph(2.7, 'btn', { x: 240, y: 82, width: 160, height: 40 }, { duration: 1 });
    stage.move(2.7, 'bt', { x: 44, y: -198, duration: 1 });
    stage.resize(2.7, 'bt', 1.18, { duration: 1 });
    stage.exit(3.7, 'bt', { duration: 0 });
    stage.highlight(3.4, 'btn', { duration: 0.5 });
    stage.focus(5.3, ['btn', 'bt', 'tb', 'ph']);
  },
};
