import { offendingScheme } from '#kimen-shared/url-scheme';
import { Linking } from 'react-native';

function hasHttpAuthority(url: string): boolean {
  // URL and its origin getter are not consistent across the native and test runtimes.
  const authority =
    /^https?:\/\/(?:[^/?#@]*@)?(?:\[[\da-f:.]+\]|[^:/?#@[\]%<>^|]+)(?::([0-9]*))?(?=[/?#]|$)/iu.exec(
      url,
    );
  if (!authority || Number(authority[1] ?? 0) > 65_535) return false;
  for (const character of url) {
    const code = character.charCodeAt(0);
    if (code <= 0x20 || (code >= 0x7f && code <= 0x9f)) return false;
  }
  return true;
}

/** Dispatch a native link to the system or to the app's relative router. */
export function navigateNative(href: string, route?: (destination: string) => void): void {
  const destination = href.trim();
  if (!destination || destination.includes('\\') || offendingScheme(destination)) return;
  const scheme = /^[a-z][a-z0-9+.-]*:/iu.exec(destination)?.[0];
  if (scheme) {
    const normalized = scheme.toLowerCase() + destination.slice(scheme.length);
    if (hasHttpAuthority(normalized)) void Linking.openURL(normalized).catch(() => undefined);
  } else if (!destination.startsWith('//')) {
    route?.(destination);
  }
}
