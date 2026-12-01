// @spec:273-scenes-video-systems
import { defineCustomElement } from '../dist/components/ki-scene-title-card.js';
import input from './fixtures/references/title-card/card/spec.json';
import { runVideoSceneContract } from './video-systems-fixture.js';

runVideoSceneContract({
  input,
  name: 'Chapter card',
  define: defineCustomElement,
  starts: [0, 1.6, 3.6],
  ends: [1.599, 3.599, 6],
  title: {
    playback: 'S1 plays the authored narration to completion',
    geometry: 'S2 has two title lines inside the stage',
    invalid: 'S3 reports all errors and clears an invalid replacement',
    reduced: 'S4 shows the full end of every cue under reduced motion',
    keyboard: 'S5 advances using keyboard focus',
    accessible: 'S6 exposes its name and live caption',
    theme: 'S7 restyles one painted part',
  },
  geometry: { selector: '[part="t1"] text, [part="t2"] text', count: 2 },
  invalidData: { number: '02', kicker: 9, title: ['One'] },
  paths: ['data.kicker', 'data.title', 'say'],
  part: { id: 'n', neighbor: 'k', token: '--ki-scene-accent-text', property: 'fill' },
});
