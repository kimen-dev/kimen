import { expect, it, vi } from 'vitest';
import { createSearchRequests, dismissSearch } from './ki-search.request.js';

it('requests only the final draft and cancels pending requests on commit', () => {
  vi.useFakeTimers();
  try {
    let draft = 'ro';
    const request = vi.fn(() => draft);
    const requests = createSearchRequests((callback, delay) => {
      const id = setTimeout(callback, delay);
      return () => {
        clearTimeout(id);
      };
    }, request);
    requests.queue();
    vi.advanceTimersByTime(180);
    draft = 'rome';
    requests.queue();
    vi.advanceTimersByTime(200);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveReturnedWith('rome');
    requests.queue();
    requests.cancel();
    vi.advanceTimersByTime(200);
    expect(request).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});

it('clears an entered query before dismissing an empty view', () => {
  expect(dismissSearch('Paris')).toBe('clear');
  expect(dismissSearch('')).toBe('close');
});
