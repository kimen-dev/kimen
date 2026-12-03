import { readFileSync } from 'node:fs';

export function validateSizeBudget(label, limits, required = []) {
  const metrics = new Set([...required, ...Object.keys(limits ?? {})]);
  if (metrics.size === 0) throw new Error(`${label} must specify a size budget`);
  for (const metric of metrics) {
    const bytes = limits?.[metric];
    if (!Number.isSafeInteger(bytes) || bytes <= 0) {
      throw new Error(`${label}.${metric} must be a positive integer`);
    }
  }
}

const animationBudgetNames = [
  'engine',
  'loader',
  'sceneSheet',
  'compactCss',
  'catalogOptIn',
  'adapterOptIn',
  'player',
];

export function readAnimationSizeBudgets() {
  const path = new URL('../../packages/animation/size-budgets.json', import.meta.url);
  const budgets = JSON.parse(readFileSync(path, 'utf8'));
  for (const name of new Set([...animationBudgetNames, ...Object.keys(budgets)])) {
    validateSizeBudget(`Animation budget ${name}`, budgets[name], ['raw', 'gzip', 'brotli']);
  }
  return budgets;
}
