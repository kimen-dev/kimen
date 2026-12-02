// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import type { KiSceneProcess } from '../dist/components/ki-scene-process.js';
import { type ScenePaintHost, scenePaintSettled } from '../src/player/scene-settled.js';

export const input = {
  type: 'process',
  data: {
    items: [
      { label: 'Code', note: 'You write it' },
      { label: 'Build', note: 'It is translated' },
      { label: 'Test', note: 'It is verified' },
      { label: 'Release', note: 'It ships' },
    ],
  },
  say: [
    'Code is ready',
    'The code gets built',
    'The build gets tested',
    'Release ships',
    'Process complete',
  ],
};

export async function changed(check: () => boolean, timeout = 2500): Promise<void> {
  const deadline = performance.now() + timeout;
  while (!check()) {
    if (performance.now() > deadline) throw new Error('Scene did not paint the expected state');
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        resolve();
      }),
    );
  }
}

export async function settleFrame(scene: ScenePaintHost): Promise<void> {
  const settle = scene[scenePaintSettled];
  if (!settle) throw new Error(`Missing the paint settlement signal for ${scene.localName}`);
  await settle();
}

export async function holdFrame(
  scene: ScenePaintHost & {
    pause(): Promise<void>;
    seek(time: number): Promise<void>;
  },
  time?: number,
): Promise<void> {
  // Seeking preserves play intent. Stop the clock before fixing the paint time.
  await scene.pause();
  if (time !== undefined) await scene.seek(time);
  await settleFrame(scene);
}

export async function mount(
  spec: unknown = input,
  parent: HTMLElement = document.body,
): Promise<InstanceType<typeof KiSceneProcess>> {
  const scene = document.createElement('ki-scene-process') as InstanceType<typeof KiSceneProcess>;
  scene.autoplay = false;
  scene.loop = false;
  scene.spec = JSON.stringify(spec);
  parent.append(scene);
  await changed(
    () => scene.shadowRoot?.querySelector('[part="tk"]') !== null && scene.shadowRoot !== null,
  );
  return scene;
}

export function marker(scene: HTMLElement): number {
  const transform = scene.shadowRoot?.querySelector('[part="tk"]')?.getAttribute('transform');
  return Number(/translate\(([^\s]+)/u.exec(transform ?? '')?.[1]);
}

export function caption(scene: HTMLElement): string | null | undefined {
  return scene.shadowRoot?.querySelector('[part="caption"]')?.textContent;
}

export async function playbackPaint(
  spec: unknown,
  times: readonly number[],
): Promise<ReturnType<typeof scenePaintRecords>[]> {
  const scene = await mount(spec);
  scene.motion = 'full';
  try {
    const records: ReturnType<typeof scenePaintRecords>[] = [];
    for (const time of times) {
      await scene.seek(time);
      const svg = scene.shadowRoot?.querySelector('svg');
      if (!svg) throw new Error('Missing playback stage');
      records.push(scenePaintRecords(svg));
    }
    return records;
  } finally {
    scene.remove();
  }
}
