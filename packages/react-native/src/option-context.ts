import { cloneElement, createContext, isValidElement } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Text } from 'react-native';
import type { View, ViewProps } from 'react-native';
import { isDisplayHidden } from './accessibility-visibility.js';
import { authoredChildren } from './authored-children.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { inlineLabel, resolveAccessibleName } from './inline-label.js';

export interface OptionContext {
  readonly label: string | undefined;
  readonly children: ReactNode;
  readonly hideCaption?: boolean | undefined;
  readonly captionFallback?: string | undefined;
  readonly surface: string;
  readonly selected: boolean;
  readonly selectedFill?: string;
  readonly selectedInk?: string;
  readonly highlighted: boolean;
  readonly onActivate: () => void;
  readonly target?: Ref<ComponentRef<typeof View>> | undefined;
}
export const NativeOption = createContext<OptionContext | null>(null);

function displayedContent(content: ReactNode): ReactNode[] {
  return authoredChildren(content).flatMap((child) => {
    if (!isValidElement<ViewProps>(child) || child.type !== Text) return [child];
    if (isDisplayHidden(child.props)) return [];
    const children = displayedContent(child.props.children);
    return children.length ? [cloneElement(child, undefined, children)] : [];
  });
}

export function optionContent({ children, value, label, accessibilityLabel }: KiOptionProps): {
  label: string | undefined;
  display: string;
  children: ReactNode;
  hideCaption: boolean;
  captionFallback: string | undefined;
} {
  const content = displayedContent(children);
  const present = content.some((node) => typeof node !== 'string' || node.trim() !== '');
  const visible = inlineLabel(content, true).trim();
  const display = label ?? (visible || (present ? '' : (value ?? '')));
  const captionFallback =
    present && visible === '' && accessibilityLabel === undefined ? (label ?? value) : undefined;
  const name = resolveAccessibleName({
    accessibilityLabel,
    label,
    children,
    value: visible ? undefined : value,
  });
  return {
    label: name,
    display,
    children: present ? content : display,
    hideCaption: name === undefined && visible !== '',
    captionFallback,
  };
}
