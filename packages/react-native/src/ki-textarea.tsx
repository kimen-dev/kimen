import { normalizeLengthLimit } from '#kimen-shared/field-count';
import type { DraftSelection } from '#kimen-shared/ki-prompt-input-mentions';
import {
  fitKiTextareaEdit,
  normalizeKiTextareaNewlines,
  normalizeKiTextareaRows,
  textareaValidationMessages,
} from '#kimen-shared/textarea-form';
import { useRef } from 'react';
import type { ReactElement } from 'react';

import { fieldHint } from './field-ui.js';
import { resolveKiTextareaProps } from './generated/ki-textarea.js';
import type { KiTextareaProps } from './generated/ki-textarea.js';
import { TextField } from './text-field.js';

import { markInteractive } from './interactive-mark.js';

export type { KiTextareaProps } from './generated/ki-textarea.js';

export function KiTextarea(props: KiTextareaProps): ReactElement {
  const options = resolveKiTextareaProps(props);
  const { rows, showCount, provided, maxlengthMode, ...field } = options;
  const selection = useRef<DraftSelection | undefined>(undefined);
  const limit = maxlengthMode === 'hard' ? normalizeLengthLimit(field.maxlength) : undefined;
  const strings = textareaValidationMessages(new Intl.DateTimeFormat().resolvedOptions().locale);
  return (
    <TextField
      {...field}
      value={normalizeKiTextareaNewlines(field.value)}
      valueProvided={provided.value}
      maxlengthErrorText={
        (provided.maxlengthErrorText ? fieldHint(field.maxlengthErrorText) : undefined) ??
        strings.tooLong
      }
      validationMessages={strings}
      tag="ki-textarea"
      showCount={showCount === true}
      rows={normalizeKiTextareaRows(rows)}
      limitEdit={(draft, input) => {
        const next =
          limit === undefined
            ? normalizeKiTextareaNewlines(input)
            : fitKiTextareaEdit(draft, input, limit, selection.current);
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
