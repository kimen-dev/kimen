// @spec:273-scenes-video-systems
import { defineCustomElement } from '../dist/components/ki-scene-ui-walkthrough.js';
import input from './fixtures/references/ui-walkthrough/card/spec.json';
import { runVideoSceneContract } from './video-systems-fixture.js';

runVideoSceneContract({
  input,
  name: 'UI walkthrough',
  define: defineCustomElement,
  starts: [0, 1.6, 3.8, 6.2],
  ends: [1.599, 3.799, 6.199, 8.6],
  title: {
    playback: 'S15 plays the authored narration to completion',
    geometry: 'S16 keeps the menu and the final screen labels inside the stage',
    invalid: 'S17 reports all errors and clears an invalid replacement',
    reduced: 'S18 shows the full end of every cue under reduced motion',
    keyboard: 'S19 advances using keyboard focus',
    accessible: 'S20 exposes its name and live caption',
    theme: 'S21 restyles one painted part',
  },
  geometry: {
    selector: '[part^="m"] text, [part="h2"] text, [part="row"] text, [part="ok"] text',
    count: 6,
  },
  invalidData: {
    ...input.data,
    menu: ['Home', 'Settings'],
    screens: ['One', 'Two', 'Three'],
    setting: 23,
  },
  paths: ['data.menu', 'data.screens', 'data.setting', 'say'],
  part: { id: 'trk', neighbor: 'kn', token: '--ki-scene-accent', property: 'fill' },
});
