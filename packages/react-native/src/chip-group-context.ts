import { createContext } from 'react';
import type { View } from 'react-native';
import type { ComponentRef } from 'react';

interface ChipGroupItem {
  readonly type: 'filter' | 'assist' | 'input';
  readonly moveEarlierLabel: string | undefined;
  readonly moveLaterLabel: string | undefined;
  readonly move: (intent: 'previous' | 'next', label: string) => void;
  readonly removed: () => void;
  readonly actionRef: (node: ComponentRef<typeof View> | null) => void;
}

export const ChipGroupItemContext = createContext<ChipGroupItem | null>(null);
