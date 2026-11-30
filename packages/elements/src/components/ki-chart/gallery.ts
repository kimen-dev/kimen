import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import { chartExamples, chartExampleType } from './chart-example';

const states = [
  ['single', 'Runs per day', 'Thursday saw the most runs.'],
  ['bar', 'Runs by team', 'Platform led each day.'],
  ['stacked', 'Share of daily runs', 'Both teams contributed to Thursday’s peak.'],
  ['horizontal', 'Runs by weekday', 'Thursday led for Platform.'],
  ['line', 'Runs over time', 'Platform rose through Thursday.'],
  ['area', 'Platform runs', 'Runs nearly doubled by Thursday.'],
  ['scatter', 'Score and latency', 'Fine-tuned models score high at low latency.'],
  ['donut', 'Team share', 'Platform accounts for two thirds of runs.'],
  ['heatmap', 'Runs by team and day', 'Platform peaked on Thursday.'],
  ['bar-list', 'Tools used by agents', 'Documentation search took first place.'],
  ['tracker', 'Service uptime', 'Search had an outage on Tuesday.'],
] as const;

export default {
  html: `<div lang="en-US" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr));gap:var(--ki-space-md)">
    ${states
      .map(
        ([example, heading, description]) =>
          `<ki-chart data-example="${example}" type="${chartExampleType(example)}" heading="${heading}" description="${description}"></ki-chart>`,
      )
      .join('')}
  </div>`,
  width: 1200,
  minHeight: 700,
  async prepare(wrapper) {
    for (const [example] of states) {
      const chart = wrapper.querySelector(`ki-chart[data-example="${example}"]`);
      if (chart) Object.assign(chart, chartExamples[example]);
    }
    await settleFrames(3);
  },
} satisfies VisualGallery;
