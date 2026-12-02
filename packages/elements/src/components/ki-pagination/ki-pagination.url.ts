import { pageDestination } from './ki-pagination.model';

/** Validate against the document base and preserve relative references. */
export function pageHref(
  template: string | undefined,
  page: number,
  base: string,
): string | undefined {
  const href = pageDestination(template, page);
  if (href === undefined || template === undefined) return undefined;
  const destination = URL.parse(href, base);
  return destination &&
    /^https?:$/u.test(destination.protocol) &&
    destination.origin === URL.parse(template, base)?.origin
    ? href
    : undefined;
}
