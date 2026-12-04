/** A dismissal suppresses an outstanding preview request until the next interaction. */
export function citationDisclosureOpen(
  hasReference: boolean,
  requested: boolean,
  dismissed = false,
): boolean {
  return hasReference && requested && !dismissed;
}
