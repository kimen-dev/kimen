import { Children, cloneElement, createContext, isValidElement } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import type { View, ViewProps } from 'react-native';
import { readAccessibleContent } from './accessible-name.js';
import { isDisplayHidden } from './accessibility-visibility.js';
import { plainSlotText } from './overlay-text.js';

interface OptionContext {
  readonly label: string;
  readonly children: ReactNode;
  readonly surface: string;
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly onActivate: () => void;
  readonly target?: Ref<ComponentRef<typeof View>> | undefined;
}
export const NativeOption = createContext<OptionContext | null>(null);

function displayedContent(content: ReactNode): ReactNode {
  if (typeof content !== 'object' || content === null) return content;
  return Children.map(content, (child) => {
    if (!isValidElement<ViewProps>(child)) return child;
    if (isDisplayHidden(child.props)) return null;
    const { children } = child.props;
    return typeof children === 'function'
      ? child
      : cloneElement(child, undefined, displayedContent(children));
  });
}

export function optionContent(
  content: ReactNode,
  value: string | undefined,
): { label: string; display: string; children: ReactNode } {
  const children = displayedContent(content);
  const label = readAccessibleContent(children, { inline: true }).text || (value ?? '');
  const visible = plainSlotText(children).trim();
  return { label, display: visible || label, children: visible ? children : label };
}
