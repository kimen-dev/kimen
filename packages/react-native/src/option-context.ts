import { createContext } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import type { View } from 'react-native';
import { readAccessibleContent } from './accessible-name.js';

interface OptionContext {
  readonly surface: string;
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly onActivate: () => void;
  readonly target?: Ref<ComponentRef<typeof View>> | undefined;
}
export const NativeOption = createContext<OptionContext | null>(null);

export function optionLabel(content: ReactNode, value: string | undefined): string {
  return readAccessibleContent(content, { inline: true }).text || (value ?? '');
}
