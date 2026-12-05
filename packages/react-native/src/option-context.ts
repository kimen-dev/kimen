import { Children, cloneElement, createContext, Fragment, isValidElement } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Text } from 'react-native';
import type { View, ViewProps } from 'react-native';
import { isDisplayHidden } from './accessibility-visibility.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { inlineLabel, resolveAccessibleName } from './inline-label.js';

export interface OptionContext {
  readonly label: string | undefined;
  readonly children: ReactNode;
  readonly hideCaption?: boolean | undefined;
  readonly surface: string;
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly onActivate: () => void;
  readonly target?: Ref<ComponentRef<typeof View>> | undefined;
}
export const NativeOption = createContext<OptionContext | null>(null);

function displayedContent(content: ReactNode): ReactNode[] | null | undefined {
  return Children.map(content, (child) => {
    if (!isValidElement<ViewProps>(child)) return child;
    if (child.type === Fragment) return displayedContent(child.props.children);
    if (child.type !== Text) return child;
    if (isDisplayHidden(child.props)) return null;
    const children = displayedContent(child.props.children);
    return children?.length ? cloneElement(child, undefined, children) : null;
  });
}

export function optionContent({ children, value, label, accessibilityLabel }: KiOptionProps): {
  label: string | undefined;
  display: string;
  children: ReactNode;
  hideCaption: boolean;
} {
  const content = displayedContent(children);
  const present = content?.some((node) => typeof node !== 'string' || node.trim() !== '');
  const visible = inlineLabel(content, true).trim();
  const display = label ?? (visible || (present ? '' : (value ?? '')));
  const name = resolveAccessibleName({
    accessibilityLabel,
    label,
    children,
    value: present ? undefined : value,
  });
  return {
    label: name,
    display,
    children: present ? content : display,
    hideCaption: name === undefined && visible !== '',
  };
}
