import { normalizeKiTextareaRows } from '#kimen-shared/textarea-rows';
import type { ReactElement } from 'react';

import { resolveKiTextareaProps } from './generated/ki-textarea.js';
import type { KiTextareaProps } from './generated/ki-textarea.js';
import { TextField } from './text-field.js';

import { markInteractive } from './authored-interaction.js';

export type { KiTextareaProps } from './generated/ki-textarea.js';

export function KiTextarea(props: KiTextareaProps): ReactElement {
  const options = resolveKiTextareaProps(props);
  const { rows, showCount, provided, ...field } = options;
  return (
    <TextField
      {...field}
      valueProvided={provided.value}
      tag="ki-textarea"
      showCount={showCount === true}
      rows={normalizeKiTextareaRows(rows)}
    />
  );
}

markInteractive(KiTextarea);
