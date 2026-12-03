import { describe, expect, it } from 'vitest';
import {
  committedTime,
  createTimeLocale,
  timeConstraint,
  timeHighlight,
} from './ki-time-input.time';

describe('Time entry transitions', () => {
  const locale = createTimeLocale('en-US');
  const bounds = ['08:00', '18:00'] as const;

  it('keeps entered minutes independently of the suggested interval', () => {
    const draft = '9:17 AM';
    const minutes = locale.parse(draft);
    expect(timeConstraint(draft, minutes, true, ...bounds)).toBeUndefined();
    expect(committedTime(minutes)).toBe('09:17');
  });

  it('distinguishes empty, unreadable and out-of-range drafts', () => {
    expect(timeConstraint('', undefined, true, ...bounds)).toBe('valueMissing');
    expect(timeConstraint('09:', undefined, false, ...bounds)).toBe('badInput');
    expect(timeConstraint('07:59', 479, false, ...bounds)).toBe('rangeUnderflow');
    expect(timeConstraint('18:01', 1081, false, ...bounds)).toBe('rangeOverflow');
    expect(committedTime(undefined)).toBe('');
  });

  it('starts on the edited slot or the requested end of the list', () => {
    expect(timeHighlight([540, 570, 600], 570, true)).toBe(1);
    expect(timeHighlight([540, 570, 600], 557, true)).toBe(2);
    expect(timeHighlight([540, 570, 600], 557, false)).toBe(0);
  });
});
