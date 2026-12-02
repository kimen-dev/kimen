import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface WalkthroughData {
  readonly menu: readonly string[];
  readonly screens: readonly string[];
  readonly setting: string;
  readonly done: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const namespace = 'http://www.w3.org/2000/svg';

export const definition: SceneDefinition<WalkthroughData> = {
  descriptor: {
    id: 'ui-walkthrough',
    name: 'UI walkthrough',
    family: 'video-pieces',
    question: 'How do I do it in the interface?',
    use: 'To show a cursor opening a destination and switching on a setting in a simplified interface.',
    avoid: 'For an exact screen recording or a procedure without an interface.',
    fields: {
      menu: {
        kind: 'list',
        min: 3,
        max: 3,
        required: true,
        item: { ...text, target: { pattern: 'm{i}', slot: 'text' } },
      },
      screens: { kind: 'list', min: 2, max: 2, required: true, item: text },
      setting: { ...text, target: { pattern: 'row', slot: 'text' } },
      done: { ...text, target: { pattern: 'ok', slot: 'text' } },
    },
    parts: [
      { pattern: 'm{i}', list: 'menu' },
      ...['win', 'sel', 'h1', 'h2', 'row', 'ok', 'trk', 'kn', 'cur'].map((pattern) => ({
        pattern,
      })),
    ],
    schedule: {
      profile: {
        duration: 8.6,
        steps: [
          [0, 'An app: we want to turn on dark mode.'],
          [1.6, 'First, open Settings.'],
          [3.8, 'Then, flip the switch.'],
          [6.2, 'Done: dark mode is on.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.box({ id: 'win', x: 60, y: 30, width: 520, height: 300, radius: 12 });
    stage.rect({
      id: 'chrome',
      x: 61,
      y: 31,
      width: 518,
      height: 28,
      radius: 11,
      ink: 'node-muted',
    });
    [78, 94, 110].forEach((x, i) => {
      stage.dot({ id: `chrome-${String(i)}`, x, y: 45, radius: 4, ink: 'connector' });
    });
    stage.rect({ id: 'sidebar', x: 61, y: 59, width: 140, height: 270, ink: 'surface' });
    const menuStart = 94;
    const menuGap = 32;
    const targetY = menuStart + (data.menu.length - 1) * menuGap;
    stage.rect({
      id: 'sel',
      x: 68,
      y: targetY - 18,
      width: 126,
      height: 28,
      radius: 6,
      ink: 'node-muted',
      emphasis: 'soft',
      hidden: true,
    });
    data.menu.forEach((label, index) => {
      stage.text({
        id: `m${String(index)}`,
        x: 82,
        y: menuStart + index * menuGap,
        width: 108,
        height: 24,
        text: label,
        size: 14,
        weight: 500,
        anchor: 'start',
      });
    });
    const screen = (label: string, index: number) => {
      stage.text({
        id: `h${String(index + 1)}`,
        ...(captureTextLayout ? { sourcePath: `data.screens[${String(index)}]` } : {}),
        x: 224,
        y: 98,
        width: 344,
        height: 32,
        text: label,
        family: 'display',
        size: 26,
        weight: 500,
        anchor: 'start',
        hidden: index > 0,
      });
    };
    screen(data.screens[0] ?? '', 0);
    const placeholders = [300, 260, 200].map((width, i) => {
      const id = `ph${String(i)}`;
      stage.rect({
        id,
        x: 224,
        y: 124 + i * 22,
        width,
        height: 8,
        radius: 4,
        ink: 'border',
      });
      return id;
    });
    screen(data.screens[1] ?? '', 1);
    stage.text({
      id: 'row',
      x: 224,
      y: 152,
      width: 264,
      height: 27,
      text: data.setting,
      size: 15,
      weight: 600,
      anchor: 'start',
      hidden: true,
    });
    stage.rect({
      id: 'trk',
      x: 500,
      y: 134,
      width: 50,
      height: 26,
      radius: 13,
      ink: 'connector',
      hidden: true,
    });
    stage.dot({ id: 'kn', x: 514, y: 147, radius: 10, ink: 'node', hidden: true });
    stage.text({
      id: 'ok',
      x: 224,
      y: 186,
      width: 344,
      height: 30,
      text: data.done,
      size: 14,
      weight: 600,
      anchor: 'start',
      hidden: true,
    });
    stage.custom(
      'cur',
      (document) => {
        const pointer = document.createElementNS(namespace, 'path');
        pointer.setAttribute('d', 'M0 0V17L4.6 13L7.6 20L10.4 18.8L7.5 12H13Z');
        pointer.style.fill = 'var(--_scene-ink)';
        pointer.style.stroke = 'var(--_scene-node)';
        pointer.style.strokeWidth = 'var(--_scene-stroke-connector)';
        pointer.style.strokeLinejoin = 'round';
        return pointer;
      },
      { px: 430, py: 290, opacity: 0 },
      (write, frame) => {
        write('transform', `translate(${String(frame.px)} ${String(frame.py)})`);
      },
    );

    stage.appear(0.2, 'cur', { rise: 0 });
    stage.glide(1.7, 'cur', 112, targetY - 2, { duration: 1 });
    stage.click(2.8, 112, targetY - 2);
    stage.appear(2.9, 'sel', { rise: 0 });
    stage.highlight(2.9, 'sel', { duration: 0 });
    stage.exit(3, ['h1', ...placeholders], { duration: 0.25 });
    stage.appear(3.1, ['h2', 'row'], { stagger: 0.08, rise: 0 });
    stage.appear(3.26, ['trk', 'kn'], { duration: 0.45, stagger: 0.08, rise: 0 });
    stage.glide(3.9, 'cur', 522, 150, { duration: 1 });
    stage.camera(3.9, { x: 420, y: 160, zoom: 1.6, duration: 1 });
    stage.focus(4.6, ['m2', 'h2', 'row', 'trk', 'kn', 'win']);
    stage.click(5, 522, 150);
    stage.move(5.1, 'kn', { x: 24, y: 0, duration: 0.35 });
    stage.unhl(5.1, 'sel', { duration: 0 });
    stage.highlight(5.1, 'trk');
    stage.camera(6.3, { x: 320, y: 180, zoom: 1, duration: 0.9 });
    stage.unfocus(6.3);
    stage.appear(6.5, 'ok', { rise: 0 });
    stage.good(6.5, 'ok');
  },
};
