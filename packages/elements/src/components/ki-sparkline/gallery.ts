import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<div lang="en-US" style="display:grid;gap:var(--ki-space-xl)">
    <ki-stat label="Runs" value="18" delta="3" delta-label="since yesterday">
      <ki-sparkline slot="chart" values="5,8,7,9,13,15,18" height="36" area label="Runs, last seven days"></ki-sparkline>
    </ki-stat>
    <p>Deploys this week <ki-sparkline values="4,6,5,7,9" tone="neutral" width="64" height="18" label="Deploys, last week"></ki-sparkline> <strong>9</strong></p>
    <ki-stat label="Net change" value="+4">
      <ki-sparkline slot="chart" type="bar" values="3,-2,5,-4,6,2,4" height="36" label="Net change, last seven days"></ki-sparkline>
    </ki-stat>
    <p>Daily runs <ki-sparkline type="bar" values="4,6,5,7,9" tone="neutral" width="64" height="18" label="Runs, last five days"></ki-sparkline> <strong>9</strong></p>
    <div dir="rtl"><ki-sparkline values="9,5,9,5,2" width="128" height="24" label="Deploys, this week"></ki-sparkline></div>
  </div>`,
  width: 400,
  async prepare() {
    await settleFrames(3);
  },
} satisfies VisualGallery;
