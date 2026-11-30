import { measurementTones } from '../ki-chart/chart-contract';
import { linear } from '../ki-chart/chart-math';

type StateTone = (typeof measurementTones)[number];

export interface MeterThreshold {
  at: number;
  tone: StateTone;
  status: string;
}

interface MeterLevel {
  min: number;
  max: number;
  value: number;
  ratio: number;
}

export function meterLevel(min: number, max: number, value: number): MeterLevel {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    min = 0;
    max = 100;
  }
  value = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
  return { min, max, value, ratio: linear([min, max], [0, 1])(value) };
}

export function meterBands(bands: string, min: number, max: number): number[] {
  const edges = new Set(
    bands
      .split(',')
      .filter((edge) => edge.trim())
      .map(Number)
      .filter((edge) => edge > min && edge < max),
  );
  return [min, ...[...edges].sort((a, b) => a - b).slice(0, 2), max];
}

export function thresholdStatus(
  level: MeterLevel,
  thresholds: readonly MeterThreshold[],
): MeterThreshold | undefined {
  let selected: MeterThreshold | undefined;
  for (const threshold of thresholds) {
    if (
      Number.isFinite(threshold.at) &&
      threshold.at >= level.min &&
      threshold.at <= level.value &&
      (!selected || threshold.at >= selected.at) &&
      measurementTones.includes(threshold.tone) &&
      threshold.status.trim()
    ) {
      selected = threshold;
    }
  }
  return selected;
}

export function gaugeTarget(ratio: number): { x1: number; y1: number; x2: number; y2: number } {
  const angle = ratio * Math.PI;
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  return { x1: 68 - 47 * x, y1: 68 - 47 * y, x2: 68 - 61 * x, y2: 68 - 61 * y };
}
