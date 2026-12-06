import type { OverlayFocusRestoration } from './overlay-focus.js';
import { useOverlayFocus } from './overlay-focus.js';
import type { OverlayModalProps } from './overlay-modal.js';
import { OverlayModalWindow, useModalTranslucency } from './overlay-modal.js';

interface KeyedOverlayModalProps extends OverlayModalProps {
  presentationId: number;
  restoration?: OverlayFocusRestoration | undefined;
  onDismissed?: (() => void) | undefined;
  onSettled?: (() => void) | undefined;
}

export function KeyedOverlayModal({
  present,
  presentationId,
  moveFocus = true,
  focusReady = true,
  onSettled,
  ...props
}: KeyedOverlayModalProps) {
  const translucent = useModalTranslucency();
  const focus = useOverlayFocus({
    ...props,
    present,
    presentationId,
    moveFocus,
    ready: focusReady,
    onSettled,
  });
  return (
    <OverlayModalWindow
      {...(present ? props : undefined)}
      key={presentationId}
      translucent={translucent}
      visible={present}
      entry={focus.target}
      onShow={() => {
        focus.show(presentationId);
      }}
      onDismiss={() => {
        focus.dismiss(presentationId);
      }}
    />
  );
}
