import { normalizeLengthLimit } from '#kimen-shared/field-count';
import { normalizeKiTextareaRows } from '#kimen-shared/textarea-rows';
import { useRef } from 'react';
import type { ReactElement } from 'react';

import { resolveKiTextareaProps } from './generated/ki-textarea.js';
import type { KiTextareaProps } from './generated/ki-textarea.js';
import { fitTextEdit } from './text-edits.js';
import type { DraftSelection } from './text-edits.js';
import { TextField } from './text-field.js';

import { markInteractive } from './interactive-mark.js';

export type { KiTextareaProps } from './generated/ki-textarea.js';

export function KiTextarea(props: KiTextareaProps): ReactElement {
  const options = resolveKiTextareaProps(props);
  const { rows, showCount, provided, ...field } = options;
  const selection = useRef<DraftSelection | undefined>(undefined);
  const limit = field.maxlengthMode === 'hard' ? normalizeLengthLimit(field.maxlength) : undefined;
  return (
    <TextField
      {...field}
      valueProvided={provided.value}
      tag="ki-textarea"
      showCount={showCount === true}
      rows={normalizeKiTextareaRows(rows)}
      limitEdit={
        limit === undefined
          ? undefined
          : (draft, input) => {
              const next = fitTextEdit(draft, input, limit, selection.current);
              if (next !== draft) selection.current = undefined;
              return next;
            }
      }
      rememberSelection={
        limit === undefined
          ? undefined
          : (text, range) => {
              selection.current = { ...range, text };
            }
      }
    />
  );
}

markInteractive(KiTextarea);
