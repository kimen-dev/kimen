import { useEffect, useState } from 'react';
import { KiButton } from '@kimen/react/ki-button';
import { KiToast } from '@kimen/react/ki-toast';

export function ArchiveNotice({ undoUntil, onUndo }: { undoUntil: number; onUndo: () => void }) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(
      () => {
        setDismissed(true);
      },
      Math.max(0, undoUntil - Date.now()),
    );
    return () => {
      clearTimeout(timeout);
    };
  }, [undoUntil]);

  return (
    <KiToast
      dismissed={dismissed}
      onKiDismiss={() => {
        setDismissed(true);
      }}
    >
      Conversation archived.
      <KiButton
        slot="action"
        size="sm"
        type="button"
        variant="ghost"
        onClick={() => {
          if (Date.now() < undoUntil) onUndo();
        }}
      >
        Undo
      </KiButton>
    </KiToast>
  );
}
