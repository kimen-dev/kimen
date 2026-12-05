import type { ReactElement } from 'react';

import { contentItems } from './ai-content.js';
import { CopyControl } from './copy-control.js';
import { resolveKiCopyButtonProps } from './generated/ki-copy-button.js';
import type { KiCopyButtonProps } from './generated/ki-copy-button.js';
import { resolveAccessibleName } from './inline-label.js';

export type { KiCopyButtonProps } from './generated/ki-copy-button.js';

const defaults = resolveKiCopyButtonProps({});

export function KiCopyButton(props: KiCopyButtonProps): ReactElement {
  const options = resolveKiCopyButtonProps(props);
  const items = contentItems(options.children);
  const visible = items.some(
    (child) =>
      typeof child === 'object' ||
      (child != null && typeof child !== 'boolean' && String(child).trim() !== ''),
  );
  const label = resolveAccessibleName({
    accessibilityLabel: options.accessibilityLabel,
    label: options.provided.label ? options.label : undefined,
    children: options.children,
    wrapped: true,
    defaultName: defaults.label,
  });
  return (
    <CopyControl
      options={options}
      label={label ?? defaults.label}
      caption={visible ? options.children : undefined}
    />
  );
}
