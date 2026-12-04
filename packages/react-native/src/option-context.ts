import { createContext } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import type { View } from 'react-native';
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

export function optionContent(
  content: ReactNode,
  value: string | undefined,
): { label: string; display: string; children: ReactNode } {
  const label = readAccessibleContent(content, { inline: true }).text || (value ?? '');
  const visible = plainSlotText(content, isDisplayHidden).trim();
  return { label, display: visible || label, children: visible ? content : label };
}
