// GENERATED from packages/elements/src/utils/url-scheme.ts.
// Shared with the catalog at build time, without a runtime package dependency.
const SUPPORTED_SCHEMES: ReadonlySet<string> = new Set(['http', 'https']);

/** Renderer-owned scope for URLs inside Markdown content. */
export const MARKDOWN_ORIGINS_ATTRIBUTE = 'data-ki-markdown-origins';

/** Renderer-owned scope for URLs inside rich-text editor values. */
export const RICH_TEXT_ORIGINS_ATTRIBUTE = 'data-ki-rich-text-origins';

/** A C0 control or space, or a DEL/C1 control: what URL parsers trim or drop. */
function isControlOrSpace(code: number): boolean {
  return code <= 0x20 || (code >= 0x7f && code <= 0x9f);
}

/**
 * The scheme of a URL value that is NOT on the allowlist, or null when the
 * value is a relative reference or an http(s) URL. Control characters and
 * white space are stripped first, so `java\tscript:` and leading-newline
 * tricks cannot smuggle a live scheme past the check.
 */
export function offendingScheme(value: string): string | null {
  let normalized = '';
  for (const character of value) {
    if (!isControlOrSpace(character.codePointAt(0) ?? 0)) {
      normalized += character;
    }
  }
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):/u.exec(normalized);
  if (match === null) {
    return null;
  }
  const scheme = (match[1] ?? '').toLowerCase();
  return SUPPORTED_SCHEMES.has(scheme) ? null : scheme;
}

/** Require an explicit HTTP(S) URL without embedded spaces or controls. */
export function absoluteHttpInput(value: string): string | undefined {
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 0x20) {
    start += 1;
  }
  while (end > start && value.charCodeAt(end - 1) <= 0x20) {
    end -= 1;
  }
  const trimmed = value.slice(start, end);
  for (const character of trimmed) {
    if (isControlOrSpace(character.codePointAt(0) ?? 0)) {
      return;
    }
  }
  return /^https?:\/\//iu.test(trimmed) ? trimmed : undefined;
}

/** An unambiguous absolute HTTP(S) URL parsed by the browser. */
export function absoluteHttpUrl(value: string): URL | null {
  const input = absoluteHttpInput(value);
  if (!input) return null;
  try {
    return new URL(input);
  } catch {
    return null;
  }
}

/** Origin of an absolute HTTP(S) resource. */
export function absoluteHttpOrigin(value: string): string | null {
  return absoluteHttpUrl(value)?.origin ?? null;
}

/** Quote spaces in the tail of a single navigation URL before policy validation. */
export function escapeHttpPathSpaces(value: string): string {
  const authority = /^https?:\/\/[^/\\?#]*/iu.exec(value)?.[0];
  return authority ? authority + value.slice(authority.length).replaceAll(' ', '%20') : value;
}

/** Serialize one absolute HTTP(S) destination for a link. */
export function absoluteHttpDestination(value: string): string | undefined {
  return absoluteHttpUrl(escapeHttpPathSpaces(value))?.href;
}

/** Absolute, credential-free HTTPS URL for a sandboxed artifact preview. */
export function artifactPreviewUrl(value: string): string | undefined {
  const url = absoluteHttpUrl(value);
  return url?.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
}
