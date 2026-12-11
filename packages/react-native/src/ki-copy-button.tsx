import type { ReactElement } from 'react';

import { authoredChildren } from './authored-children.js';
import { CopyControl, copyDefaultLabel } from './copy-control.js';
import { resolveKiCopyButtonProps } from './generated/ki-copy-button.js';
import type { KiCopyButtonProps } from './generated/ki-copy-button.js';
import { inlineLabel } from './inline-label.js';
import { useLocalizer } from './locale-text.js';

export type { KiCopyButtonProps } from './generated/ki-copy-button.js';

export function KiCopyButton(props: KiCopyButtonProps): ReactElement {
  const options = resolveKiCopyButtonProps(props);
  const text = useLocalizer('ki-copy-button');
  const visible = authoredChildren(options.children).some(
    (child) => typeof child === 'object' || String(child).trim() !== '',
  );
  const spoken = options.accessibilityLabel?.trim();
  const configured = options.provided.label ? text('label', options.label.trim()) : '';
  const label = spoken?.length
    ? spoken
    : configured || inlineLabel(options.children).trim() || text('label', copyDefaultLabel);
  return (
    <CopyControl options={options} label={label} caption={visible ? options.children : undefined} />
  );
}
