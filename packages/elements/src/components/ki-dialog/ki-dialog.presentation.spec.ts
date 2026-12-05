import { expect, it } from 'vitest';

import states from './ki-dialog.presentation.cases.json';
import { nextDialogTransition } from './ki-dialog.presentation';
import type { DialogPhase } from './ki-dialog.presentation';

it.each(states)('S25 reconciles actual $actual and desired open $desired', (row) => {
  expect(nextDialogTransition(row.actual as DialogPhase, row.desired)).toBe(
    row.transition ?? undefined,
  );
});
