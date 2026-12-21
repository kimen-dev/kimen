import type { ReactElement } from 'react';
import { KiButton } from './ki-button.js';

interface SlotConfirmButtonProps {
  readonly label: string;
  readonly disabled: boolean;
  readonly onConfirm: () => void;
}

/** Compose the native action without pulling button behaviour into picker startup. */
export function SlotConfirmButton({
  label,
  disabled,
  onConfirm,
}: SlotConfirmButtonProps): ReactElement {
  return (
    <KiButton type="button" variant="primary" disabled={disabled} onClick={onConfirm}>
      {label}
    </KiButton>
  );
}
