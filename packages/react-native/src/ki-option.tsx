import { use } from 'react';
import type { ReactElement } from 'react';

import { canonicalGenUiViews } from './genui-registry.js';
import { ChoiceRow } from './choice-row.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { NativeOption, optionLabel } from './option-context.js';

export type { KiOptionProps } from './generated/ki-option.js';

export function KiOption(props: KiOptionProps): ReactElement | null {
  const options = resolveKiOptionProps(props);
  const owner = use(NativeOption);
  if (!owner) return null;
  return (
    <ChoiceRow
      label={optionLabel(options.children, options.value)}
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
