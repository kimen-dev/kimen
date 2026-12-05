import { isValidElement } from 'react';
import type { ReactElement } from 'react';

import { authoredChildren } from './authored-children.js';
import { resolveAuthoredValue } from './authored-value.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { resolveKiSelectProps } from './generated/ki-select.js';
import type { KiSelectProps } from './generated/ki-select.js';
import { KiOption } from './ki-option.js';
import { NativeOption, optionContent } from './option-context.js';
import { OptionCaption } from './option-caption.js';
import { plainSlotText } from './overlay-text.js';
import { SelectControl } from './select-control.js';
import type { OptionRow } from './select-control.js';

export type { KiSelectProps } from './generated/ki-select.js';

export function KiSelect(props: KiSelectProps): ReactElement {
  const options = resolveKiSelectProps(props);
  // Carry React's reconciliation keys from the roster to the rendered providers.
  const roster: OptionRow[] = [];
  for (const child of authoredChildren(options.children)) {
    if (!isValidElement<KiOptionProps>(child) || child.type !== KiOption || child.key === null)
      continue;
    const option = resolveKiOptionProps(child.props);
    const value = resolveAuthoredValue(option.value, plainSlotText(option.children), option.label);
    const text = optionContent(option);
    const fallback = text.captionFallback;
    roster.push({
      identity: child.key,
      label: text.display || (text.captionFallback ?? ''),
      accessibleLabel: text.label,
      content: text.children,
      hideCaption: text.hideCaption,
      renderCaption:
        fallback && !option.label
          ? (captionProps) => (
              <OptionCaption key={child.key} {...captionProps} fallback={fallback}>
                {text.children}
              </OptionCaption>
            )
          : undefined,
      render: (presentation) => (
        <NativeOption.Provider
          key={child.key}
          value={fallback ? { ...presentation, captionFallback: fallback } : presentation}
        >
          {child}
        </NativeOption.Provider>
      ),
      value,
      disabled: option.disabled,
    });
  }
  return <SelectControl options={options} roster={roster} />;
}
