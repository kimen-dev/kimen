import { cloneElement, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { authoredChildren } from './authored-children.js';
import { resolveAuthoredValue } from './authored-value.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { resolveKiSelectProps } from './generated/ki-select.js';
import type { KiSelectProps } from './generated/ki-select.js';
import { KiDivider } from './ki-divider.js';
import { KiOption } from './ki-option.js';
import { KiOptionGroup } from './ki-option-group.js';
import { NativeOption, optionContent } from './option-context.js';
import { OptionCaption } from './option-caption.js';
import { plainSlotText } from './overlay-text.js';
import { SelectControl } from './select-control.js';
import type { ListEntry, OptionRow } from './select-control.js';
import type { KiOptionGroupProps } from './generated/ki-option-group.js';

export type { KiSelectProps } from './generated/ki-select.js';

type Child = ReturnType<typeof authoredChildren>[number];

// The select's children in order, with the children of each group following its
// own element so the heading comes first. A group's children take its key as a
// prefix, so their keys stay unique among the select's own.
function listChildren(children: ReactNode): Child[] {
  return authoredChildren(children).flatMap((child) =>
    isValidElement<KiOptionGroupProps>(child) && child.type === KiOptionGroup
      ? [
          child,
          ...authoredChildren(child.props.children).map((inner) =>
            isValidElement(inner)
              ? cloneElement(inner, { key: `${String(child.key)}${String(inner.key)}` })
              : inner,
          ),
        ]
      : [child],
  );
}

export function KiSelect(props: KiSelectProps): ReactElement {
  const options = resolveKiSelectProps(props);
  // Carry React's reconciliation keys from the roster to the rendered providers.
  const roster: OptionRow[] = [];
  // What the list paints: the rows, with group headings and rules between
  // them. Navigation and typeahead walk the rows only.
  const outline: ListEntry[] = [];
  for (const child of listChildren(options.children)) {
    if (isValidElement<KiOptionGroupProps>(child) && child.type === KiOptionGroup) {
      outline.push({ kind: 'heading', key: String(child.key), label: child.props.label });
      continue;
    }
    if (isValidElement(child) && child.type === KiDivider) {
      outline.push({ kind: 'separator', key: String(child.key) });
      continue;
    }
    if (!isValidElement<KiOptionProps>(child) || child.type !== KiOption || child.key === null)
      continue;
    outline.push({ kind: 'option', identity: child.key });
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
  return <SelectControl options={options} roster={roster} outline={outline} />;
}
