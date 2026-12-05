import type { ReactElement } from 'react';

import { ChipControl } from './chip-control.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { KiChipProps } from './generated/ki-chip.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { inlineLabel, resolveAccessibleName } from './inline-label.js';

export type { KiChipProps } from './generated/ki-chip.js';

export function KiChip(props: KiChipProps): ReactElement | null {
  const options = resolveKiChipProps(props);
  const label = resolveAccessibleName(options) ?? '';
  return (
    <ChipControl
      options={options}
      label={label}
      removeName={label || inlineLabel(options.children, true).trim()}
    />
  );
}

canonicalGenUiViews.set(KiChip, 'ki-chip');
