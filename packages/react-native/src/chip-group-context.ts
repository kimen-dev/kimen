import { createContext } from 'react';
import type { View } from 'react-native';
import type { ComponentRef, ComponentType } from 'react';

type ChipTarget = ComponentRef<typeof View>;

export interface ChipGripProps {
  readonly label: string;
  readonly reorderLabel: string;
  readonly reorderHelp: string | undefined;
  readonly actionRef: ((node: ChipTarget | null) => void) | undefined;
  readonly onPressedChange: (pressed: boolean) => void;
}

interface ChipGroupItem {
  readonly Grip?: ComponentType<ChipGripProps> | undefined;
  readonly type: 'filter' | 'assist' | 'input';
  readonly moveEarlierLabel: string | undefined;
  readonly moveLaterLabel: string | undefined;
  readonly move: (intent: 'previous' | 'next', label: string) => void;
  readonly removed: () => void;
  readonly actionRef: (node: ChipTarget | null) => void;
  readonly reorder?:
    | {
        readonly picked: boolean;
        readonly pick: (label: string) => void;
        readonly start: () => void;
        readonly update: (x: number, y: number) => void;
        readonly drop: (x: number, y: number, label: string) => void;
        readonly cancel: () => void;
      }
    | undefined;
}

export const ChipGroupItemContext = createContext<ChipGroupItem | null>(null);
