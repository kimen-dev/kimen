/** Scroll heights are rounded, while the current scroll offset can be fractional. */
export function isAtConversationEnd(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
): boolean {
  return scrollHeight - clientHeight - scrollTop <= 1;
}

export function shouldFollowConversation(
  enabled: boolean,
  away: boolean,
  atEnd: boolean,
  jumping: boolean,
): boolean {
  return enabled && !jumping && (!away || atEnd);
}

export function conversationAwayFromEnd(
  away: boolean,
  atEnd: boolean,
  offset: number,
  followedOffset: number | undefined,
): boolean {
  // A queued scroll can report the previous end after more content has arrived.
  return !atEnd && (away || offset !== followedOffset);
}
