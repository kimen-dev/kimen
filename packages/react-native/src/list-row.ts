import {
  listItemLabel,
  listItemOptionValue,
  normalizeListItemText,
} from '#kimen-shared/list-item-text';
import { createContext } from 'react';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import type { View } from 'react-native';

import { readAccessibleContent } from './accessible-name.js';
import { hasAuthoredName, isAuthoredControl } from './authored-interaction.js';
import type { KiListItemProps } from './generated/ki-list-item.js';
import { inlineLabel } from './inline-label.js';

export interface ListRow {
  readonly id: string;
  readonly index: number;
  readonly label: string;
  readonly value: string | undefined;
  readonly disabled: boolean;
  readonly authoredSelected: boolean;
  readonly focusTarget: RefObject<ComponentRef<typeof View> | null>;
}

export interface ListRowContextValue {
  readonly index: number;
  readonly mode: 'none' | 'single' | 'multiple';
  readonly selected: ReadonlySet<string>;
  readonly register: (row: ListRow) => void;
  readonly unregister: (id: string) => void;
  readonly activate: (id: string) => void;
}

export const ListRowContext = createContext<ListRowContextValue | null>(null);

function rowText(content: ReactNode, authoredValue = false): string {
  return readAccessibleContent(content, {
    textOnly: true,
    authoredValue,
    exclude: (node) => {
      const { props } = node;
      if (isAuthoredControl(node)) return true;
      if (!authoredValue && props.importantForAccessibility === 'no') return false;
      const role = props.role ?? props.accessibilityRole;
      return (
        hasAuthoredName(props) || (role !== undefined && role !== 'none' && role !== 'presentation')
      );
    },
  });
}

export function listRowIdentity(props: KiListItemProps): {
  label: string;
  value: string;
  primary: string;
  detail: string;
} {
  const { children, secondary, value } = props;
  const primary = normalizeListItemText(
    rowText(children) || inlineLabel(children, false, isAuthoredControl),
  );
  const detail = normalizeListItemText(rowText(secondary));
  return {
    primary,
    detail,
    value: listItemOptionValue(value, normalizeListItemText(rowText(children, true))),
    label: listItemLabel(primary, detail),
  };
}
