export type Fps = 24 | 25 | 30 | 50 | 60;
export type Transition = 'cut' | 'fade';

interface SceneTiming {
  readonly duration: number;
  readonly cues: readonly (readonly [number, string])[];
  readonly transition: Transition;
}

export interface Timeline {
  readonly duration: number;
  readonly scenes: readonly (SceneTiming & { readonly start: number; readonly fade: number })[];
}

export function composeTimeline(
  scenes: readonly SceneTiming[],
  hold: number,
  fadeDuration: number,
): Timeline {
  let duration = 0;
  const normalize = (seconds: number) => Math.round(seconds * 1_000_000) / 1_000_000;
  const positioned = scenes.map((scene, index) => {
    const fade = index > 0 && scene.transition === 'fade' ? fadeDuration : 0;
    const start = normalize(duration + fade);
    duration = normalize(start + scene.duration + hold);
    return { ...scene, start, fade };
  });
  return { scenes: positioned, duration };
}

export function frameTime(index: number, fps: Fps): number {
  return index / fps;
}

export function frameTimestamp(index: number, fps: Fps): number {
  return Math.round((index * 1_000_000) / fps);
}

export function frameCount(duration: number, fps: Fps): number {
  // Arithmetic on authored decimal timings can land just above an integer.
  return Math.ceil(duration * fps - 1e-8);
}

export function frameDuration(index: number, fps: Fps, duration: number): number {
  const end = Math.min(frameTimestamp(index + 1, fps), Math.round(duration * 1_000_000));
  return end - frameTimestamp(index, fps);
}

function subtitleTime(seconds: number): string {
  const ms = Math.round(seconds * 1000);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(Math.floor(ms / 3_600_000))}:${two(Math.floor(ms / 60_000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
}

export function subtitles(timeline: Timeline): string {
  const cues = timeline.scenes.flatMap(({ cues: lines, start }) =>
    lines.map(([time, say]) => ({ start: start + time, say })),
  );
  return cues
    .map(({ start, say }, index) => {
      const end = cues[index + 1]?.start ?? timeline.duration;
      return `${String(index + 1)}\n${subtitleTime(start)} --> ${subtitleTime(end)}\n${say.trim().replace(/\s*[\r\n]+\s*/gu, ' ')}\n`;
    })
    .join('\n');
}
