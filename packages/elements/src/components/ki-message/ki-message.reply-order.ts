/** A visible message with no explicit role is an assistant reply. */
export function isAssistantReplyRole(role: string | null | undefined): boolean {
  return role !== 'user' && role !== 'event';
}
