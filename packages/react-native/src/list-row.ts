import {
  listItemLabel,
  listItemOptionValue,
  normalizeListItemText,
} from '#kimen-shared/list-item-text';
import { createContext } from 'react';
import type { ReactNode } from 'react';

import { readAccessibleContent } from './accessible-name.js';
import { hasAuthoredName, isAuthoredControl } from './authored-interaction.js';
import type { KiListItemProps } from './generated/ki-list-item.js';

export interface ListRow {
  readonly id: string;
  readonly index: number;
  readonly label: string;
  readonly value: string;
  readonly disabled: boolean;
  readonly authoredSelected: boolean;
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

function rowText(content: ReactNode): string {
  return readAccessibleContent(content, {
    textOnly: true,
    exclude: (node) => {
      const { props } = node;
      if (isAuthoredControl(node)) return true;
      if (props.importantForAccessibility === 'no') return false;
      const role = props.role ?? props.accessibilityRole;
      return (
        hasAuthoredName(props) || (role !== undefined && role !== 'none' && role !== 'presentation')
      );
    },
  }).text;
}

export function listRowIdentity(props: KiListItemProps): Pick<ListRow, 'label' | 'value'> & {
  primary: string;
  detail: string;
} {
  const { children, secondary, value } = props;
  const primary = normalizeListItemText(rowText(children));
  const detail = normalizeListItemText(rowText(secondary));
  return {
    primary,
    detail,
    value: listItemOptionValue(value, primary),
    label: listItemLabel(primary, detail),
  };
}
