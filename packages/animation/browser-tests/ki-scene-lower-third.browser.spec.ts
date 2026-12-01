// @spec:273-scenes-video-systems
import { defineCustomElement } from '../dist/components/ki-scene-lower-third.js';
import input from './fixtures/references/lower-third/card/spec.json';
import { runVideoSceneContract } from './video-systems-fixture.js';

runVideoSceneContract({
  input,
  name: 'Lower third',
  define: defineCustomElement,
  starts: [0, 1.6, 3.2, 5.8],
  ends: [1.599, 3.199, 5.799, 7.4],
  title: {
    playback: 'S8 plays the authored narration to completion',
    geometry: 'S9 fits the name and role over the speaker with a source note',
    invalid: 'S10 reports all errors and clears an invalid replacement',
    reduced: 'S11 shows the full end of every cue under reduced motion',
    keyboard: 'S12 advances using keyboard focus',
    accessible: 'S13 exposes its name and live caption',
    theme: 'S14 restyles one painted part',
  },
  geometry: {
    selector: '[part="nt"] text, [part="rt"] text, [part="note"] text',
    count: 3,
    time: 5.799,
  },
  invalidData: { name: 7, color: 'red' },
  paths: ['data.color', 'data.name', 'data.role', 'say'],
  part: { id: 'nb', neighbor: 'rb', token: '--ki-scene-node', property: 'fill' },
});
