import type { PlotContext } from './chart-layout';
import { drawTrend } from './chart-line';

export function drawArea(
  context: PlotContext,
  active: number,
  continuous: boolean,
): ReturnType<typeof drawTrend> {
  return drawTrend(context, active, continuous, true, true);
}
