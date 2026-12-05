import { offendingScheme } from '#kimen-shared/url-scheme';
import { Linking } from 'react-native';

let guardedActivations: WeakSet<object> | undefined;

/** Named click actions in a guarded spec consume the component's default navigation. */
export function cancelNavigationFor(activation: () => void): void {
  (guardedActivations ??= new WeakSet()).add(activation);
}

export function allowsNavigation(activation: (() => void) | undefined): boolean {
  // WeakSet.has returns false for an absent callback.
  return !guardedActivations?.has(activation as object);
}

/** Dispatch an already validated destination without interpreting it again. */
export function dispatchNativeLink(
  destination: string,
  absolute: boolean,
  route?: (destination: string) => void,
): void {
  if (absolute) void Linking.openURL(destination).catch(() => undefined);
  else route?.(destination);
}

/** Dispatch a native link to the system or to the app's relative router. */
export function navigateNative(
  href: string,
  route?: (destination: string) => void,
  beforeExternalOpen?: () => void,
  hostOwnsAbsolute = false,
): void {
  const destination = href.trim();
  if (!destination || offendingScheme(destination)) return;
  const scheme = /^[a-z][a-z0-9+.-]*:/iu.exec(destination)?.[0];
  if (scheme) {
    const normalized = scheme.toLowerCase() + destination.slice(scheme.length);
    if (hostOwnsAbsolute) route?.(normalized);
    else {
      beforeExternalOpen?.();
      dispatchNativeLink(normalized, true);
    }
  } else if (!destination.startsWith('//') && !destination.includes('\\')) {
    dispatchNativeLink(destination, false, route);
  }
}
