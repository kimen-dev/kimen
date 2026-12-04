import { expect, it } from 'vitest';
import {
  messageAction,
  messageAuthor,
  replyBranchAction,
  replyBranchStatus,
} from './ki-message.behavior';
import { isAssistantReplyRole } from './ki-message.reply-order';

it('S3 S9 recognises shared message actions and resolves the author', () => {
  expect(messageAction('regenerate')).toBe('regenerate');
  expect(messageAction('good')).toBe('good');
  expect(messageAction('bad')).toBe('bad');
  expect(messageAction('copy')).toBeUndefined();
  expect(messageAuthor('user', '  Mart  ')).toBe('Mart');
  expect(messageAuthor('user', '')).toBe('You said');
});

it('S1 classifies assistant replies in a chronological message sequence', () => {
  expect([undefined, 'assistant', 'event', 'user'].filter(isAssistantReplyRole)).toEqual([
    undefined,
    'assistant',
  ]);
});

it('S4 S5 S10 reports a valid branch without mutating the displayed one', () => {
  const branch = { index: 2, count: 3 };
  expect(replyBranchAction(branch, 'previous')).toBe(1);
  expect(replyBranchAction(branch, 'next')).toBe(3);
  expect(replyBranchAction({ index: 3, count: 3 }, 'next')).toBeUndefined();
  expect(replyBranchStatus(branch, 'Response {index} of {count}')).toBe('Response 2 of 3');
});
