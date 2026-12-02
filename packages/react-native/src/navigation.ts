import { absoluteHttpOrigin, offendingScheme } from '#kimen-shared/url-scheme';
import { Linking } from 'react-native';

/** Dispatch a native link to the system or to the app's relative router. */
export function navigateNative(href: string, route?: (destination: string) => void): void {
  const destination = href.trim();
  if (!destination || destination.includes('\\') || offendingScheme(destination)) return;
  const scheme = /^[a-z][a-z0-9+.-]*:/iu.exec(destination)?.[0];
  if (scheme) {
    // React Native's URL origin getter expects a lowercase HTTP(S) scheme.
    const normalized = scheme.toLowerCase() + destination.slice(scheme.length);
    if (absoluteHttpOrigin(normalized)) void Linking.openURL(normalized).catch(() => undefined);
  } else if (!destination.startsWith('//')) {
    route?.(destination);
  }
}
