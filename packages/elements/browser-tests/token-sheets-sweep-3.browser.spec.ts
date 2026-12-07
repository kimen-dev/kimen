// @spec:166-tokens-core-and-component-sheets
import { describe, it } from 'vitest';

import {
  expectTokenSheetPaint,
  TOKEN_SHEET_SWEEP_TIMEOUT_MS,
  tokenSheetEntries,
  useTokenSheetFixture,
} from './token-sheets.fixture';

useTokenSheetFixture();

describe('a page loads only the token CSS its components need', () => {
  it.each(tokenSheetEntries(3))(
    'S2 $tag renders with the core and its own sheet as it does with the full sheet',
    expectTokenSheetPaint,
    TOKEN_SHEET_SWEEP_TIMEOUT_MS,
  );
});
