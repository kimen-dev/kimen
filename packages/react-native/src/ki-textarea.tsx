import '#kimen-glyph/circle-alert';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useComponentTheme } from './theme-context.js';
import {
  localizedTextareaMessages,
  normalizeKiTextareaNewlines,
  normalizeKiTextareaRows,
} from '#kimen-shared/textarea-form';
import type { ReactElement } from 'react';

import { fieldHint } from './field-ui.js';
import { resolveKiTextareaProps } from './generated/ki-textarea.js';
import type { KiTextareaProps } from './generated/ki-textarea.js';
import { TextField } from './text-field.js';

import { markInteractive } from './interactive-mark.js';
import { useLocalizer } from './locale-text.js';

export type { KiTextareaProps } from './generated/ki-textarea.js';

export function KiTextarea(props: KiTextareaProps): ReactElement {
  const options = resolveKiTextareaProps(props);
  const { rows, showCount, provided, maxlengthMode, ...field } = options;
  const { tokens } = useComponentTheme('ki-textarea');
  const messages = localizedTextareaMessages(useLocalizer('ki-textarea'));
  return (
    <TextField
      testID={options.testID}
      {...field}
      value={normalizeKiTextareaNewlines(field.value)}
      valueProvided={provided.value}
      maxlengthErrorText={
        (provided.maxlengthErrorText
          ? fieldHint(field.maxlengthErrorText)?.replaceAll('{max}', String(field.maxlength ?? ''))
          : undefined) ?? messages.tooLong
      }
      validationMessages={messages}
      errorMark={
        <DecorativeGlyph
          name="circle-alert"
          size={tokens['ki-glyph-size-sm']}
          ink={tokens['ki-text-danger-high-em']}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
      }
      tag="ki-textarea"
      showCount={showCount === true}
      rows={normalizeKiTextareaRows(rows)}
      softMaxlength={maxlengthMode !== 'hard'}
      normalizeEdit={normalizeKiTextareaNewlines}
    />
  );
}

markInteractive(KiTextarea);
