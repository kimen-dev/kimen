// @spec:273-scenes-video-systems
import { defineCustomElement } from '../dist/components/ki-scene-sampling.js';
import input from './fixtures/references/sampling/card/spec.json';
import { runVideoSceneContract } from './video-systems-fixture.js';

runVideoSceneContract({
  input,
  name: 'Chance and sampling',
  define: defineCustomElement,
  starts: [0, 2.2, 4.2, 7.6],
  ends: [2.199, 4.199, 7.599, 9.6],
  title: {
    playback: 'S29 plays the authored narration to completion',
    geometry: 'S30 fits forty settled balls inside the stage',
    invalid: 'S31 reports all errors and clears an invalid replacement',
    reduced: 'S32 shows the full end of every cue under reduced motion',
    keyboard: 'S33 advances using keyboard focus',
    accessible: 'S34 exposes its name and live caption',
    theme: 'S35 restyles one painted part',
  },
  geometry: { selector: '[part="balls"] circle', count: 40 },
  invalidData: { count: 40, seed: 5 },
  paths: ['data.count', 'data.seed', 'say'],
  part: { id: 'bell', neighbor: 'pegs', token: '--ki-scene-accent', property: 'stroke', time: 9.6 },
});
