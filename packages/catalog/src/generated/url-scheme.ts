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
  if (/[\u007f-\u009f]/u.test(value)) return;
  return /^[\p{Cc} ]*(https?:\/\/[^\p{Cc} ]*)[\p{Cc} ]*$/iu.exec(value)?.[1];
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

/** Apply the URL parser's USVString replacement and space encoding to a navigation tail. */
export function escapeNavigationTail(value: string): string {
  // Under /u, the surrogate range matches only isolated code units.
  return value.replaceAll(/[ \ud800-\udfff]/gu, (character) =>
    character === ' ' ? '%20' : '%EF%BF%BD',
  );
}

/** Leave the authority intact for strict validation. */
export function escapeHttpTail(value: string): string {
  const authority = /^https?:\/\/[^/\\?#]*/iu.exec(value)?.[0];
  return authority ? authority + escapeNavigationTail(value.slice(authority.length)) : value;
}

/** Serialize one absolute HTTP(S) destination for a link. */
export function absoluteHttpDestination(value: string): string | undefined {
  return absoluteHttpUrl(escapeHttpTail(value))?.href;
}

/** Absolute, credential-free HTTPS URL for a sandboxed artifact preview. */
export function artifactPreviewUrl(value: string): string | undefined {
  const url = absoluteHttpUrl(value);
  return url?.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
}
