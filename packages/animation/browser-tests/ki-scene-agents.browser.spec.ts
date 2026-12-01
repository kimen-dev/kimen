// @spec:273-scenes-video-systems
import { defineCustomElement } from '../dist/components/ki-scene-agents.js';
import input from './fixtures/references/agents/card/spec.json';
import { runVideoSceneContract } from './video-systems-fixture.js';

runVideoSceneContract({
  input,
  name: 'Agent simulation',
  define: defineCustomElement,
  starts: [0, 1.8, 3.4, 6.2],
  ends: [1.799, 3.399, 6.199, 9.2],
  title: {
    playback: 'S22 plays the authored narration to completion',
    geometry: 'S23 fits fifty agents and three legend labels inside the stage',
    invalid: 'S24 reports all errors and clears an invalid replacement',
    reduced: 'S25 shows the full end of every cue under reduced motion',
    keyboard: 'S26 advances using keyboard focus',
    accessible: 'S27 exposes its name and live caption',
    theme: 'S28 restyles one painted part',
  },
  geometry: { selector: '[part="sim"] circle, [part^="lg"] text', count: 53 },
  invalidData: { legend: ['Healthy', 'Infected'], chart: 7, note: 73 },
  paths: ['data.chart', 'data.legend', 'data.note', 'say'],
  part: { id: 'curve', neighbor: 'axes', token: '--ki-scene-negative', property: 'stroke' },
});
