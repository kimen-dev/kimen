import { offendingScheme } from '#kimen-shared/url-scheme';
import { Linking } from 'react-native';

/** Dispatch a native link to the system or to the app's relative router. */
export function navigateNative(
  href: string,
  route?: (destination: string) => void,
  beforeExternalOpen?: () => void,
): void {
  const destination = href.trim();
  if (!destination || offendingScheme(destination)) return;
  const scheme = /^[a-z][a-z0-9+.-]*:/iu.exec(destination)?.[0];
  if (scheme) {
    const normalized = scheme.toLowerCase() + destination.slice(scheme.length);
    beforeExternalOpen?.();
    void Linking.openURL(normalized).catch(() => undefined);
  } else if (!destination.startsWith('//') && !destination.includes('\\')) {
    route?.(destination);
  }
}
