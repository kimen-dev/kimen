import { createContext } from 'react';
import type { ComponentRef, Ref } from 'react';
import type { View } from 'react-native';

interface OptionContext {
  readonly surface: string;
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly onActivate: () => void;
  readonly target?: Ref<ComponentRef<typeof View>> | undefined;
}
export const NativeOption = createContext<OptionContext | null>(null);
