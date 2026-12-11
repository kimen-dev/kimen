import type { ReactElement } from 'react';

import { ChipControl } from './chip-control.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { KiChipProps } from './generated/ki-chip.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { inlineLabel, resolveAccessibleName } from './inline-label.js';
import { useLocalizer } from './locale-text.js';

export type { KiChipProps } from './generated/ki-chip.js';

export function KiChip(props: KiChipProps): ReactElement | null {
  const options = resolveKiChipProps(props);
  const localized = useLocalizer('ki-chip');
  const label = resolveAccessibleName(options) ?? '';
  if (options.removeAriaLabel === undefined && !label) {
    const caption = inlineLabel(options.children, true).trim();
    options.removeAriaLabel = `${localized('removeLabel', options.removeLabel)} ${caption}`.trim();
  }
  return <ChipControl options={options} label={label} />;
}

canonicalGenUiViews.set(KiChip, 'ki-chip');
