import type { ReactElement } from 'react';

import { readAccessibleContent } from './accessible-name.js';
import { ChipControl } from './chip-control.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { KiChipProps } from './generated/ki-chip.js';
import { canonicalGenUiViews } from './genui-registry.js';

export type { KiChipProps } from './generated/ki-chip.js';

export function KiChip(props: KiChipProps): ReactElement | null {
  const options = resolveKiChipProps(props);
  const label = readAccessibleContent(options.children).text || options.value;
  return <ChipControl options={options} label={label} />;
}

canonicalGenUiViews.set(KiChip, 'ki-chip');
