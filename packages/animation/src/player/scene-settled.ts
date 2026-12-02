// Test fixtures and the built player can be bundled separately.
export const scenePaintSettled = Symbol.for('kimen.animation.scenePaintSettled');

export interface ScenePaintHost extends HTMLElement {
  [scenePaintSettled]?: () => Promise<void>;
}

interface ScenePaintState {
  generation: number;
  ready: boolean;
  playing: boolean;
}

/** Wait through layout and ResizeObserver delivery for the current paint generation. */
export async function waitForScenePaint(
  read: () => ScenePaintState | undefined,
  fonts: { readonly ready: Promise<unknown>; readonly status: FontFaceSet['status'] },
  frame: () => Promise<unknown>,
): Promise<void> {
  function sample(): ScenePaintState {
    const paint = read();
    if (!paint) throw new Error('Scene disconnected while settling its paint.');
    if (paint.playing) throw new Error('Scene is playing during gallery capture.');
    return paint;
  }
  for (;;) {
    const { generation } = sample();
    await fonts.ready;
    await frame();
    await frame();
    const paint = sample();
    if (paint.ready && paint.generation === generation && fonts.status === 'loaded') return;
  }
}
