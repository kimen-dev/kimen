import { offendingScheme } from '../../utils/url-scheme';

export function refusedImageSource(src: string): boolean {
  return Boolean(src) && offendingScheme(src) !== null;
}

export function isCurrentImageAttempt(current: boolean, failed: boolean): boolean {
  return current && !failed;
}

export function imagePresentation(
  src: string,
  description: string | undefined,
  decorative: boolean,
  failed: boolean,
  fallbackLabel: string,
): { alt: string; fallbackName: string; showImage: string | boolean } {
  const alt = description?.trim() ?? '';
  return {
    alt,
    fallbackName: alt ? `${fallbackLabel}: ${alt}` : fallbackLabel,
    showImage: src && src.trim() !== '' && !failed && (decorative || alt),
  };
}
