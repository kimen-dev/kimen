import {
  listItemLabel,
  listItemOptionValue,
  normalizeListItemText,
} from '#kimen-shared/list-item-text';
import { createContext, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { hasAuthoredName, isAuthoredControl } from './authored-interaction.js';
import type { KiListItemProps } from './generated/ki-list-item.js';
import { overlayTextRuns } from './overlay-text.js';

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

function rowText(content: ReactNode, separator = ' '): string {
  return overlayTextRuns(content)
    .map((entry) => {
      if (typeof entry === 'string') return entry;
      const { node } = entry;
      if (!isValidElement<ViewProps>(node) || (node.type !== Text && node.type !== View)) return '';
      const props = node.props;
      const role = props.role ?? props.accessibilityRole;
      const semanticRole = role !== undefined && role !== 'none' && props.role !== 'presentation';
      if (
        StyleSheet.flatten(props.style)?.display === 'none' ||
        isAuthoredControl(node) ||
        hasAuthoredName(props) ||
        semanticRole
      )
        return '';
      return rowText(props.children, node.type === Text ? '' : ' ');
    })
    .join(separator);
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
