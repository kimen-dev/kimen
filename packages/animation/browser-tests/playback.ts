import { type PlaybackTiming, playbackTiming } from '../src/player/player-clock.js';

// Leave room for setup, assertions, and the per-scene deadline below.
export const playbackTestTimeout = 30_000;

export function playbackDeadline(duration: number, { tempo, hold }: PlaybackTiming): number {
  // The clock credits at most 50 ms per RAF, so a busy CI runner can take
  // several times the nominal playback time to finish.
  return Math.ceil((duration + hold) * tempo * 4_000 + 2_000);
}

export function remainingPlaybackDeadline(scene: HTMLElement): number {
  const timeline = scene.shadowRoot?.querySelector<HTMLInputElement>('[part="timeline"]');
  if (!timeline) throw new Error(`Missing playback timeline for ${scene.localName}`);
  const css = getComputedStyle(scene);
  const setting = (name: 'tempo' | 'hold') =>
    Number.parseFloat(
      css.getPropertyValue(`--ki-scene-${name}`).trim() ||
        css.getPropertyValue(`--ki-motion-narrative-${name}`),
    );
  const remaining = Number(timeline.max) - timeline.valueAsNumber;
  return playbackDeadline(remaining, playbackTiming(setting('tempo'), setting('hold')));
}

export async function playThrough(
  scene: HTMLElement,
  start: () => Promise<unknown>,
): Promise<void> {
  const timeout = remainingPlaybackDeadline(scene);
  const listener = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const end = new Promise<void>((complete, reject) => {
    scene.addEventListener(
      'ki-end',
      () => {
        complete();
      },
      { once: true, signal: listener.signal },
    );
    timer = setTimeout(() => {
      reject(new Error(`${scene.localName} did not emit ki-end within ${String(timeout)} ms`));
    }, timeout);
  });
  try {
    await Promise.all([end, Promise.resolve().then(start)]);
  } finally {
    clearTimeout(timer);
    listener.abort();
  }
}
