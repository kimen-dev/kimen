import { offendingScheme } from '../../utils/url-scheme';

export function refusedImageSource(src: string): boolean {
  return Boolean(src) && offendingScheme(src) !== null;
}

export function isCurrentImageAttempt(current: boolean, failed: boolean): boolean {
  return current && !failed;
}

export function showImageSource(
  src: string | null | undefined,
  namedOrDecorative: string | boolean,
  failed: boolean,
): string | boolean | undefined {
  return !failed && src?.trim() && namedOrDecorative;
}

export function imageFallbackName(label: string, alt: string): string {
  return alt ? `${label}: ${alt}` : label;
}
