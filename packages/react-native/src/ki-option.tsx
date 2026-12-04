import { use } from 'react';
import type { ReactElement } from 'react';

import { canonicalGenUiViews } from './genui-registry.js';
import { ChoiceRow } from './choice-row.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { NativeOption } from './option-context.js';
import { plainSlotText } from './overlay-text.js';

export type { KiOptionProps } from './generated/ki-option.js';

export function KiOption(props: KiOptionProps): ReactElement | null {
  const options = resolveKiOptionProps(props);
  const owner = use(NativeOption);
  if (!owner) return null;
  const label = plainSlotText(options.children).trim();
  return (
    <ChoiceRow
      label={label || (options.value ?? '')}
      description={options.description}
      leading={options.start}
      disabled={options.disabled}
      {...owner}
    >
      {options.children}
    </ChoiceRow>
  );
}

canonicalGenUiViews.set(KiOption, 'ki-option');
