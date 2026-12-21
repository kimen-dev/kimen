import type {
  groupConversations,
  KiConversationHistoryItem,
} from '#kimen-shared/ki-conversation-list-data';
import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { Text, View } from 'react-native';
import type { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import { passiveAccessibility } from './passive-focus.js';
import { useComponentTheme } from './theme-context.js';

export interface ConversationGroupProps {
  options: ReturnType<typeof resolveKiConversationListProps>;
  groups: ReturnType<typeof groupConversations>;
}

export function ConversationGroups({
  groups,
  options,
  renderItem,
}: ConversationGroupProps & { renderItem: (item: KiConversationHistoryItem) => ReactNode }) {
  const { tokens } = useComponentTheme('ki-conversation-list');
  const headings: Record<string, string> = {
    pinned: options.pinnedLabel,
    today: options.todayLabel,
    yesterday: options.yesterdayLabel,
    recent: options.recentLabel,
  };
  const gap = tokens['ki-layout-spacing-sm'];
  return groups.map((group) => (
    <View key={group.key} style={{ gap }}>
      <Text
        {...passiveAccessibility()}
        accessibilityRole="header"
        style={{
          color: tokens['ki-text-med-em'],
          fontSize: tokens['ki-typography-size-caption-2'],
          fontWeight: tokens['ki-typography-weight-body-semibold'],
          textTransform: 'uppercase',
          letterSpacing:
            tokens['ki-typography-letter-spacing-spaced-out'].em *
            tokens['ki-typography-size-caption-2'],
        }}
      >
        {group.month ?? headings[group.key]}
      </Text>
      {group.items.map((item) => (
        <Fragment key={item.id}>{renderItem(item)}</Fragment>
      ))}
    </View>
  ));
}
