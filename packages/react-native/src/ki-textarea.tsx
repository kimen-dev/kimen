import { normalizeLengthLimit } from '#kimen-shared/field-count';
import {
  defaultMaxlengthErrorText,
  normalizeKiTextareaNewlines,
  normalizeKiTextareaRows,
} from '#kimen-shared/textarea-form';
import { useRef } from 'react';
import type { ReactElement } from 'react';

import { fieldHint } from './field-ui.js';
import { resolveKiTextareaProps } from './generated/ki-textarea.js';
import type { KiTextareaProps } from './generated/ki-textarea.js';
import { fitTextEdit } from './text-edits.js';
import type { DraftSelection } from './text-edits.js';
import { TextField } from './text-field.js';

import { markInteractive } from './interactive-mark.js';

export type { KiTextareaProps } from './generated/ki-textarea.js';

export function KiTextarea(props: KiTextareaProps): ReactElement {
  const options = resolveKiTextareaProps(props);
  const { rows, showCount, provided, maxlengthMode, ...field } = options;
  const selection = useRef<DraftSelection | undefined>(undefined);
  const limit = maxlengthMode === 'hard' ? normalizeLengthLimit(field.maxlength) : undefined;
  return (
    <TextField
      {...field}
      value={normalizeKiTextareaNewlines(field.value)}
      valueProvided={provided.value}
      maxlengthErrorText={fieldHint(field.maxlengthErrorText) ?? defaultMaxlengthErrorText}
      tag="ki-textarea"
      showCount={showCount === true}
      rows={normalizeKiTextareaRows(rows)}
      limitEdit={(draft, input) => {
        const normalized = normalizeKiTextareaNewlines(input);
        const next =
          limit === undefined
            ? normalized
            : fitTextEdit(draft, normalized, limit, selection.current);
        if (next !== draft) selection.current = undefined;
        return next;
      }}
      rememberSelection={(text, range) => {
        selection.current = { ...range, text };
      }}
    />
  );
}

markInteractive(KiTextarea);
