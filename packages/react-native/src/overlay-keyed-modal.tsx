import type { OverlayFocusRestoration } from './overlay-focus.js';
import { useOverlayFocus } from './overlay-focus.js';
import type { OverlayModalProps } from './overlay-modal.js';
import { OverlayModalWindow } from './overlay-modal.js';

interface KeyedOverlayModalProps extends OverlayModalProps {
  presentationId: number;
  restoration?: OverlayFocusRestoration | undefined;
  onDismissed?: (() => void) | undefined;
}

export function KeyedOverlayModal({
  present,
  presentationId,
  moveFocus = true,
  focusReady = true,
  ...props
}: KeyedOverlayModalProps) {
  const focus = useOverlayFocus({
    ...props,
    present,
    presentationId,
    moveFocus,
    ready: focusReady,
  });
  const retained = focus.retained.includes(presentationId)
    ? focus.retained
    : [...focus.retained, presentationId];
  return retained.map((id) => {
    const show = () => {
      focus.show(id);
    };
    const dismiss = () => {
      focus.dismiss(id);
    };
    if (id !== presentationId || !present)
      return (
        <OverlayModalWindow
          key={id}
          visible={false}
          entry={focus.target}
          onShow={show}
          onDismiss={dismiss}
        />
      );

    return (
      <OverlayModalWindow
        {...props}
        key={id}
        visible
        entry={focus.target}
        onShow={show}
        onDismiss={dismiss}
      />
    );
  });
}
