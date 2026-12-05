import { AnchoredOverlay, type OverlayPositioner } from '../../utils/anchored-overlay';
import { resolveOverlayPosition } from '../../utils/anchored-overlay-position';
import { overlayPlacementKey, trackOverlayPosition } from '../../utils/anchored-overlay-tracker';

const position: OverlayPositioner = (popup, trigger, view, onMove, onDisconnect) => {
  popup.setAttribute('data-managed-position', '');
  const readGap = () => Number.parseFloat(view.getComputedStyle(popup).scrollMarginBlockStart) || 0;
  const { stop } = trackOverlayPosition(popup, trigger, view, onMove, onDisconnect, () =>
    overlayPlacementKey(popup, trigger, view, readGap()),
  );
  return {
    update(triggerRect = trigger.getBoundingClientRect()) {
      const offset = readGap();
      const { clientWidth: width, clientHeight: height } = popup.ownerDocument.documentElement;
      const available = Math.max(triggerRect.top, height - triggerRect.bottom) - offset;
      const room = Math.min(height, Math.max(0, available));
      popup.style.setProperty(
        '--_ki-select-managed-anchor-width',
        `${String(Math.min(triggerRect.width, width))}px`,
      );
      popup.style.maxInlineSize = `${String(width)}px`;
      popup.style.maxBlockSize = `min(var(--ki-select-listbox-max-block-size), ${String(room)}px)`;
      const { x, y } = resolveOverlayPosition({
        placement: 'bottom-start',
        offset,
        dir: view.getComputedStyle(trigger).direction === 'rtl' ? 'rtl' : 'ltr',
        triggerRect,
        popupRect: popup.getBoundingClientRect(),
        viewport: { width, height },
      });
      popup.style.left = `${String(x)}px`;
      popup.style.top = `${String(y)}px`;
    },
    cleanup() {
      stop();
      popup.removeAttribute('data-managed-position');
      for (const property of [
        '--_ki-select-managed-anchor-width',
        'max-inline-size',
        'max-block-size',
        'left',
        'top',
      ]) {
        popup.style.removeProperty(property);
      }
    },
  };
};
const options = { position };

interface ManagedListbox {
  show: (popup: HTMLElement, trigger: HTMLButtonElement) => void;
  hide: () => void;
}

export function createManagedListbox(): ManagedListbox {
  const overlay = new AnchoredOverlay();
  return {
    show(popup: HTMLElement, trigger: HTMLButtonElement): void {
      popup.hidden = false;
      overlay.show(popup, trigger, options);
    },
    hide(): void {
      overlay.hide();
    },
  };
}
