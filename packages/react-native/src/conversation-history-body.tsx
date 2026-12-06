import {
  conversationDeleteFocus,
  conversationRename,
  conversationRowAction,
} from '#kimen-shared/ki-conversation-list-data';
import type { KiConversationHistoryItem } from '#kimen-shared/ki-conversation-list-data';
import { lazy, useLayoutEffect, useRef, useState } from 'react';
import { DeferredCompositeSheet } from './deferred-composite-sheet.js';
import { HistoryRow } from './conversation-history-row.js';
import { ConversationGroups } from './conversation-groups.js';
import type { ConversationGroupProps } from './conversation-groups.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

const HistoryDeleteAction = lazy(async () => ({
  default: (await import('./conversation-delete-action.js')).ConversationDeleteAction,
}));

export function ConversationHistoryBody({
  options,
  groups,
  newChat,
}: ConversationGroupProps & { newChat: OverlayOpenerRef }) {
  const {
    cancelLabel,
    confirmDeleteLabel,
    deleteLabel,
    items,
    onKiDelete,
    onKiOpenConversation,
    onKiPin,
    onKiRename,
    readOnly,
  } = options;
  const { tokens } = useComponentTheme('ki-conversation-list', 'ki-menu');
  const fill = tokens['ki-conversation-list-bg'];
  const ink = tokens['ki-conversation-list-fg'];
  const gap = tokens['ki-layout-spacing-sm'];
  const [editing, setEditing] = useState<{ id: string; draft: string }>();
  const [deleting, setDeleting] = useState<KiConversationHistoryItem>();
  const [deleteReport, setDeleteReport] = useState<string>();
  const rowTargets = useRef(new Map<string, OverlayFocusTarget>());
  const renameTarget = useRef<string | undefined>(undefined);
  const deleteTargets = useRef<readonly string[]>([]);
  useLayoutEffect(() => {
    if (readOnly) {
      setEditing(undefined);
      setDeleting(undefined);
    }
  }, [readOnly]);

  useLayoutEffect(() => {
    if (editing || renameTarget.current === undefined) return;
    focusOverlayTarget(rowTargets.current.get(renameTarget.current));
    renameTarget.current = undefined;
  }, [editing]);

  useLayoutEffect(() => {
    if (deleteReport === undefined) return;
    setDeleteReport(undefined);
    onKiDelete?.({ id: deleteReport });
  }, [deleteReport, onKiDelete]);

  function manage(value: string, item: KiConversationHistoryItem) {
    if (readOnly) return;
    const action = conversationRowAction(value, item);
    switch (action?.kind) {
      case 'rename':
        setEditing({ id: action.id, draft: action.draft });
        break;
      case 'pin':
        onKiPin?.({ id: action.id, pinned: action.pinned });
        break;
      case 'delete':
        deleteTargets.current = [item.id];
        setDeleting(action.item);
        break;
    }
  }

  function finishRename(item: KiConversationHistoryItem, cancelled: boolean) {
    if (editing?.id !== item.id) return;
    renameTarget.current = item.id;
    setEditing(undefined);
    if (!cancelled) {
      const detail = conversationRename(item, editing.draft);
      if (detail) onKiRename?.(detail);
    }
  }

  return (
    <>
      <ConversationGroups
        options={options}
        groups={groups}
        renderItem={(item) => (
          <HistoryRow
            item={item}
            trustedItems={Array.isArray(items)}
            options={options}
            editing={editing?.id === item.id ? editing.draft : undefined}
            onOpen={onKiOpenConversation}
            setTarget={(target) => {
              if (target) rowTargets.current.set(item.id, target);
              else rowTargets.current.delete(item.id);
            }}
            manage={(value) => {
              manage(value, item);
            }}
            setDraft={(draft) => {
              setEditing({ id: item.id, draft });
            }}
            finishRename={(cancelled) => {
              finishRename(item, cancelled);
            }}
          />
        )}
      />
      <DeferredCompositeSheet
        open={!readOnly && deleting !== undefined}
        setOpen={() => {
          setDeleting(undefined);
        }}
        role="dialog"
        label={confirmDeleteLabel}
        loading={[confirmDeleteLabel]}
        closeLabel={cancelLabel}
        ink={ink}
        lightDismiss={false}
        onClosed={() => {
          const destination = deleteTargets.current
            .map((id) => rowTargets.current.get(id))
            .find((target) => target !== undefined);
          focusOverlayTarget(destination ?? newChat.current);
        }}
        surface={{
          backgroundColor: fill,
          maxWidth: tokens['ki-menu-max-inline-size'],
          padding: gap,
          borderRadius: tokens['ki-conversation-list-radius'],
        }}
      >
        {(_entry, close) => (
          <HistoryDeleteAction
            confirmation={confirmDeleteLabel}
            label={deleteLabel}
            fill={fill}
            ink={ink}
            disabled={!deleting}
            onActivate={() => {
              if (!deleting) return;
              deleteTargets.current = conversationDeleteFocus(
                groups.flatMap((group) => group.items.map(({ id }) => id)),
                deleting.id,
              );
              close();
              setDeleteReport(deleting.id);
            }}
          />
        )}
      </DeferredCompositeSheet>
    </>
  );
}
