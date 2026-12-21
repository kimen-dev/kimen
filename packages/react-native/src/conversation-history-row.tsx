import { KiSpinner } from './ki-spinner.js';
import '#kimen-glyph/ellipsis';

import {
  conversationMetadata,
  isCurrentConversation,
} from '#kimen-shared/ki-conversation-list-data';
import type { KiConversationHistoryItem } from '#kimen-shared/ki-conversation-list-data';
import { conversationHref } from '#kimen-shared/ki-conversation-list-href';
import { Pressable, Text, TextInput, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { useFocusOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import type { KiMenuSelectDetail } from './generated/ki-menu.js';
import { dispatchNativeLink } from './navigation.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { SimpleActionMenu } from './simple-action-menu.js';
import type { SimpleMenuAction } from './simple-action-menu.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

interface HistoryOptionsProps {
  name: string;
  items: readonly SimpleMenuAction[];
  closeLabel: string;
  onSelect: (detail: KiMenuSelectDetail) => void;
}

function HistoryOptions({ name, items, closeLabel, onSelect }: HistoryOptionsProps) {
  const { tokens } = useComponentTheme();
  const focus = useFocusOutline();
  const target = tokens['ki-layout-touch-target'];
  return (
    <SimpleActionMenu
      anchor={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          focusable
          onAccessibilityTap={() => undefined}
          {...focus.events}
          style={({ pressed }) => ({
            minWidth: target,
            minHeight: target,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: tokens['ki-button-xs-radius'],
            borderWidth: tokens['ki-control-border-width'],
            borderColor: pressed
              ? tokens['ki-button-quaternary-neutral-active-border']
              : tokens['ki-button-quaternary-neutral-rest-border'],
            backgroundColor: pressed
              ? tokens['ki-button-quaternary-neutral-active-bg']
              : tokens['ki-button-quaternary-neutral-rest-bg'],
            ...focus.outline,
          })}
        >
          <DecorativeGlyph
            name="ellipsis"
            ink={tokens['ki-button-quaternary-neutral-rest-fg']}
            size={tokens['ki-glyph-size-sm']}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
        </Pressable>
      }
      closeLabel={closeLabel}
      placement="bottom-end"
      onSelect={onSelect}
      actions={items}
    />
  );
}

interface HistoryRowProps {
  item: KiConversationHistoryItem;
  trustedItems: boolean;
  options: ReturnType<typeof resolveKiConversationListProps>;
  editing: string | undefined;
  onOpen: ReturnType<typeof resolveKiConversationListProps>['onKiOpenConversation'];
  setTarget: (target: OverlayFocusTarget | null) => void;
  manage: (value: string) => void;
  setDraft: (draft: string) => void;
  finishRename: (cancelled: boolean) => void;
}

export function HistoryRow({
  item,
  trustedItems,
  options,
  editing,
  onOpen,
  setTarget,
  manage,
  setDraft,
  finishRename,
}: HistoryRowProps) {
  const {
    cancelLabel,
    current,
    currentLabel,
    deleteLabel,
    nameLabel,
    optionsLabel,
    pinLabel,
    readOnly,
    renameLabel,
    runningLabel,
    unpinLabel,
  } = options;
  const { tokens } = useComponentTheme('ki-conversation-list', 'ki-menu');
  const { route } = useThemeContext();
  const fill = tokens['ki-conversation-list-bg'];
  const ink = tokens['ki-conversation-list-fg'];
  const gap = tokens['ki-layout-spacing-sm'];
  const renameFocus = useFocusOutline();
  const field = {
    flex: 1,
    minWidth: tokens['ki-layout-touch-target'],
    minHeight: tokens['ki-layout-touch-target'],
    paddingHorizontal: gap,
    borderWidth: tokens['ki-control-border-width'],
    borderRadius: tokens['ki-control-radius-item'],
    borderColor: ink,
    color: ink,
    fontSize: tokens['ki-typography-size-body'],
  };
  const selected = isCurrentConversation(item, current);
  const href = conversationHref(item, trustedItems);
  const absolute = /^https?:/u.test(href ?? '');
  const destination = absolute || route ? href : undefined;
  const metadata = conversationMetadata(item);
  const rowName = metadata ? `${item.title}, ${metadata}` : item.title;
  const rowFill = selected ? tokens['ki-conversation-list-row-current-bg'] : fill;
  const rowInk = selected ? tokens['ki-conversation-list-row-current-fg'] : ink;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap,
        backgroundColor: rowFill,
        borderRadius: tokens['ki-button-sm-radius'],
      }}
    >
      {!readOnly && editing !== undefined ? (
        <>
          <TextInput
            autoFocus
            accessibilityLabel={nameLabel}
            returnKeyType="done"
            value={editing}
            onChangeText={(draft) => {
              setDraft(draft);
            }}
            onSubmitEditing={() => {
              finishRename(false);
            }}
            {...renameFocus.events}
            style={{ ...field, ...renameFocus.outline }}
          />
          <CompositeAction
            label={renameLabel}
            paint={{ fill: rowFill, ink: rowInk }}
            onActivate={() => {
              finishRename(false);
            }}
          >
            {(color) => <Text style={{ color }}>{renameLabel}</Text>}
          </CompositeAction>
          <CompositeAction
            label={cancelLabel}
            paint={{ fill: rowFill, ink: rowInk }}
            onActivate={() => {
              finishRename(true);
            }}
          >
            {(color) => <Text style={{ color }}>{cancelLabel}</Text>}
          </CompositeAction>
        </>
      ) : (
        <>
          <CompositeAction
            controlRef={(target) => {
              setTarget(target);
            }}
            label={selected ? currentLabel.replaceAll('{label}', () => rowName) : rowName}
            accessibilityRole={destination ? 'link' : 'button'}
            accessibilityState={{ selected }}
            paint={{ fill: rowFill, ink: rowInk, pressedFill: rowFill }}
            radius={tokens['ki-button-sm-radius']}
            style={{
              flex: 1,
              justifyContent: 'flex-start',
            }}
            onActivate={() => {
              if (!destination) {
                onOpen?.({ id: item.id });
                return;
              }
              dispatchNativeLink(destination, absolute, route);
            }}
          >
            {(color) => (
              <View style={{ flexShrink: 1 }}>
                <Text style={{ color, fontSize: tokens['ki-typography-size-body'] }}>
                  {item.title}
                </Text>
                {metadata && (
                  <Text
                    style={{
                      color: selected ? color : tokens['ki-text-med-em'],
                      fontSize: tokens['ki-typography-size-caption-2'],
                    }}
                  >
                    {metadata}
                  </Text>
                )}
              </View>
            )}
          </CompositeAction>
          {item.running && <KiSpinner size="sm" label={runningLabel} />}
          {!readOnly && (
            <HistoryOptions
              name={`${optionsLabel} ${rowName}`}
              closeLabel={cancelLabel}
              items={[
                { value: 'rename', label: renameLabel },
                {
                  value: 'pin',
                  label: item.pinned ? unpinLabel : pinLabel,
                },
                { value: 'delete', label: deleteLabel, tone: 'danger' },
              ]}
              onSelect={({ value }) => {
                manage(value);
              }}
            />
          )}
        </>
      )}
    </View>
  );
}
