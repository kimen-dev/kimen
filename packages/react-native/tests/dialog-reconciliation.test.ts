// @native:ki-dialog
// @spec:012-ki-dialog
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from '@jest/globals';
import { nextDialogTransition } from '#kimen-shared/ki-dialog-presentation';
import type { DialogPhase } from '#kimen-shared/ki-dialog-presentation';

const states = JSON.parse(
  readFileSync(
    resolve(__dirname, '../../elements/src/components/ki-dialog/ki-dialog.presentation.cases.json'),
    'utf8',
  ),
) as {
  actual: DialogPhase;
  desired: boolean;
  dispatching?: boolean;
  transition: 'opening' | 'closing' | null;
}[];

it.each(states)('S25 reconciles actual $actual and desired open $desired', (row) => {
  expect(nextDialogTransition(row.actual, row.desired, row.dispatching)).toBe(
    row.transition ?? undefined,
  );
});
