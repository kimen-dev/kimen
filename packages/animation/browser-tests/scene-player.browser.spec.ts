// @spec:274-animation-explainer
import { expect, it, vi } from 'vitest';

import css from '../src/player/scene.css?raw';
import { type PreparedPiece, ScenePlayer } from '../src/player/scene-player.js';
import { definition } from '../src/scenes/process.js';
import { caption, changed, input } from './fixture.js';

it('S1 resumes cold autoplay when scene loading outlasts the initial frame queue', async () => {
  const host = document.createElement('div');
  host.style.blockSize = '400px';
  host.style.inlineSize = '320px';
  host.style.setProperty('--ki-scene-tempo', '0.25');
  const shadow = host.attachShadow({ mode: 'open' });
  const root = document.createElement('div');
  const style = document.createElement('style');
  style.textContent = css;
  shadow.append(style, root);
  document.body.append(host);
  await document.fonts.ready;

  type Piece = PreparedPiece<typeof input.data>;
  let finishLoading: ((piece: Piece) => void) | undefined;
  const player = new ScenePlayer(
    host,
    root,
    () =>
      new Promise<Piece>((resolve) => {
        finishLoading = resolve;
      }),
    {
      spec: JSON.stringify(input),
      autoplay: true,
      loop: false,
      controls: false,
      motion: 'full',
      stageLabel: 'Process',
      controlsLabel: 'Playback controls',
      playLabel: 'Play',
      pauseLabel: 'Pause',
      previousLabel: 'Previous step',
      nextLabel: 'Next step',
      stepsLabel: 'Steps',
      stepLabel: 'Step {step}',
      timelineLabel: 'Timeline',
      errorLabel: 'Unable to display explainer',
      missingSpecLabel: 'Supply one explainer spec.',
      sceneLabel: 'Scene {scene} of {total}',
    },
    { step: vi.fn(), end: vi.fn() },
  );
  const run = vi.spyOn(player, 'run');
  try {
    player.connect();
    await changed(() => run.mock.calls.some(([, eligible]) => eligible));
    const sampled = run.mock.calls.length;
    await new Promise<void>((ready) =>
      requestAnimationFrame(() => {
        ready();
      }),
    );
    expect(run.mock.calls).toHaveLength(sampled);
    expect(run.mock.results.every(({ value }) => value === false)).toBe(true);
    expect(root.querySelector('svg')).toBeNull();
    if (!finishLoading) throw new Error('Missing deferred source');
    finishLoading({
      title: 'Release',
      locale: 'en',
      scenes: [{ definition, scene: { ...input, transition: 'cut' } }],
    });
    await changed(() => caption(host) === input.say[1]);
  } finally {
    player.disconnect();
    host.remove();
  }
});
