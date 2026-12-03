import { expect, it } from 'vitest';
import { canRetryToolCall, toolCallExpanded, visibleStatus } from './ki-tool-call.behavior';

it('keeps explicit overrides and only opens failures automatically', () => {
  expect(toolCallExpanded(undefined, 'failed')).toBe(true);
  expect(toolCallExpanded(undefined, 'running')).toBe(false);
  expect(toolCallExpanded(false, 'failed')).toBe(false);
  expect(toolCallExpanded(true, 'pending')).toBe(true);
});

it('limits retry to failed and retryable calls', () => {
  expect(visibleStatus('approval')).toBe('approval');
  expect(canRetryToolCall('failed', false)).toBe(false);
  expect(canRetryToolCall('running', true)).toBe(false);
  expect(canRetryToolCall('failed', true)).toBe(true);
});
