import { execFileSync } from 'node:child_process';
import type { styles } from './support.js';

export function yogaNode(parent: number, style: ReturnType<typeof styles>): string {
  const fields = Object.entries(style).flatMap(([name, value]) =>
    typeof value === 'string' || typeof value === 'number'
      ? [`${name} ${JSON.stringify(String(value))}`]
      : [],
  );
  return [parent, 'view', fields.length, ...fields].join(' ');
}

interface LayoutFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function measureYoga(
  probe: string,
  width: number,
  height: number,
  rows: string[],
): LayoutFrame[] {
  return execFileSync(probe, [String(width), String(height)], {
    encoding: 'utf8',
    input: rows.join('\n'),
  })
    .trim()
    .split('\n')
    .map((row) => {
      const [left = NaN, top = NaN, right = NaN, bottom = NaN] = row.split(' ').map(Number);
      return { x: left, y: top, width: right - left, height: bottom - top };
    });
}
