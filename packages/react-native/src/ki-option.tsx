import { use } from 'react';
import type { ReactElement } from 'react';

import { canonicalGenUiViews } from './genui-registry.js';
import { ChoiceRow } from './choice-row.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { OptionCaption } from './option-caption.js';
import { OptionEnd } from './option-end.js';
import { NativeOption } from './option-context.js';

export type { KiOptionProps } from './generated/ki-option.js';

export function KiOption(props: KiOptionProps): ReactElement | null {
  const options = resolveKiOptionProps(props);
  const owner = use(NativeOption);
  if (!owner) return null;
  const { captionFallback, ...presentation } = owner;
  return (
    <ChoiceRow
      testID={options.testID}
      description={options.description}
      leading={options.start}
      trailing={options.end == null ? undefined : <OptionEnd>{options.end}</OptionEnd>}
      disabled={options.disabled}
      {...presentation}
      renderCaption={
        captionFallback
          ? (captionProps) => <OptionCaption {...captionProps} fallback={captionFallback} />
          : undefined
      }
    />
  );
}

canonicalGenUiViews.set(KiOption, 'ki-option');
