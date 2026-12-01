import type { SceneDefinition } from '../engine/stage.js';

interface LowerThirdData {
  readonly name: string;
  readonly role: string;
  readonly note?: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const namespace = 'http://www.w3.org/2000/svg';

export const definition: SceneDefinition<LowerThirdData> = {
  descriptor: {
    id: 'lower-third',
    name: 'Lower third',
    family: 'video-pieces',
    question: 'Who is speaking?',
    use: 'To introduce a speaker or a place with a name and a role or context.',
    avoid: 'For explaining a subject or opening a new chapter.',
    fields: {
      name: { ...text, target: { pattern: 'nt', slot: 'text' } },
      role: { ...text, target: { pattern: 'rt', slot: 'text' } },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: ['backdrop', 'speaker', 'bar', 'nb', 'nt', 'rb', 'rt', 'note'].map((pattern) => ({
      pattern,
    })),
    schedule: {
      profile: {
        duration: 7.4,
        steps: [
          [0, 'Someone speaks to camera.'],
          [1.6, 'The lower third comes in: who she is...'],
          [3.2, '...and what she does.'],
          [5.8, 'It is read, and it goes.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.rect({ id: 'backdrop', x: 0, y: 0, width: 640, height: 360, fill: 'node-muted' });
    stage.custom(
      'speaker',
      (document) => {
        const group = document.createElementNS(namespace, 'g');
        for (const d of [
          'M330 360C330 270 370 236 430 236S530 270 530 360Z',
          'M380 160a50 54 0 1 0 100 0a50 54 0 1 0 -100 0',
        ]) {
          const path = document.createElementNS(namespace, 'path');
          path.setAttribute('d', d);
          path.style.fill = 'var(--_scene-border)';
          path.style.stroke = 'var(--_scene-border)';
          path.style.strokeWidth = 'var(--_scene-stroke)';
          group.append(path);
        }
        return group;
      },
      {},
      () => undefined,
    );
    stage.rect({
      id: 'bar',
      x: 40,
      y: 250,
      width: 6,
      height: 0,
      radius: 2,
      tokenRadius: true,
      fill: 'accent',
    });
    stage.rect({ id: 'nb', x: 46, y: 250, width: 260, height: 40, fill: 'node' });
    stage.text({
      id: 'nt',
      x: 62,
      y: 277,
      width: 228,
      height: 32,
      text: data.name,
      anchor: 'start',
      size: 20,
      weight: 600,
    });
    stage.rect({ id: 'rb', x: 46, y: 290, width: 220, height: 26, fill: 'mark' });
    stage.text({
      id: 'rt',
      x: 62,
      y: 308,
      width: 188,
      height: 22,
      text: data.role,
      anchor: 'start',
      size: 13.5,
      weight: 500,
      ink: 'on-ink',
    });
    const note = data.note;
    if (note?.trim()) {
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          width: 272,
          height: 16,
          text: note,
          anchor: 'end',
          size: 12,
          weight: 450,
          ink: 'ink-subtle',
        });
      });
    }

    stage.morph(1.7, 'bar', { height: 66 }, { duration: 0.4 });
    stage.reveal(1.9, ['nb', 'nt'], { duration: 0.6 });
    stage.reveal(3.3, ['rb', 'rt'], { duration: 0.5 });
    stage.unreveal(5.9, ['rb', 'rt', 'nb', 'nt'], { duration: 0.5 });
    stage.morph(6.3, 'bar', { height: 0 }, { duration: 0.3 });
  },
};
