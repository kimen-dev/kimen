import type { CompareSample } from './compare-fixture.js';

const authored = import.meta.glob<CompareSample>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/spec.json',
  { import: 'default', eager: true },
);
const playback = import.meta.glob<CompareSample>(
  './fixtures/references/{quadrant,ranking}/*/playback.json',
  { import: 'default', eager: true },
);

export const samples = Object.entries(authored).map(
  ([path, sample]) =>
    [path, playback[path.replace('spec.json', 'playback.json')] ?? sample] as const,
);
