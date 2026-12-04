// @spec:115-ki-conversation
import { describe, expect, it } from 'vitest';
import {
  conversationAwayFromEnd,
  isAtConversationEnd,
  shouldFollowConversation,
} from './ki-conversation.scroll';

describe('conversation bottom detection', () => {
  it.each([
    { scrollTop: 0, scrollHeight: 120, clientHeight: 120, expected: true },
    { scrollTop: 300, scrollHeight: 420, clientHeight: 120, expected: true },
    { scrollTop: 299.5, scrollHeight: 420, clientHeight: 120, expected: true },
    { scrollTop: 298.5, scrollHeight: 420, clientHeight: 120, expected: false },
    { scrollTop: 328, scrollHeight: 420, clientHeight: 120, expected: true },
  ])('S7 detects the end at $scrollTop of $scrollHeight with viewport $clientHeight', (data) => {
    expect(isAtConversationEnd(data.scrollTop, data.scrollHeight, data.clientHeight)).toBe(
      data.expected,
    );
  });
});

describe('conversation follow policy', () => {
  it('S3 S5 S6 follows growth only while enabled and at the end or previously following', () => {
    expect(shouldFollowConversation(true, false, false, false)).toBe(true);
    expect(shouldFollowConversation(true, true, true, false)).toBe(true);
    expect(shouldFollowConversation(true, true, false, false)).toBe(false);
    expect(shouldFollowConversation(false, false, true, false)).toBe(false);
    expect(shouldFollowConversation(true, false, true, true)).toBe(false);
  });

  it('S7 ignores the queued offset of the last automatic scroll', () => {
    expect(conversationAwayFromEnd(false, false, 300, 300)).toBe(false);
    expect(conversationAwayFromEnd(false, false, 290, 300)).toBe(true);
    expect(conversationAwayFromEnd(true, true, 300, 290)).toBe(false);
  });
});
