import { createContext, use, useLayoutEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

type Dismiss = () => void;

export const OverlayEscape = createContext<Set<Dismiss> | null>(null);

/** Modal windows receive Android Back through onRequestClose instead of BackHandler. */
export function useOverlayEscape(active: boolean, dismiss: Dismiss): void {
  const modal = use(OverlayEscape);
  useLayoutEffect(() => {
    if (!active) return;
    if (modal) {
      modal.add(dismiss);
      return () => {
        modal.delete(dismiss);
      };
    }
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [active, dismiss, modal]);
}
