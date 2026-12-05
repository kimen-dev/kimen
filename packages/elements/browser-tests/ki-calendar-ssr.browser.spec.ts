// @spec:234-ki-calendar
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

interface WeekSnapshot {
  heading: string | null;
  date: string | null;
  releaseInFirstCell: boolean;
  nextReleaseVisible: boolean;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrCalendarWeek: () => Promise<{ before: WeekSnapshot; after: WeekSnapshot; errors: string[] }>;
  }
}

it('S2 S3 S14 shows the Sunday boundary event before and after enhancement', async () => {
  const result = await commands.ssrCalendarWeek();
  const week = {
    heading: 'Sunday',
    date: '2026-11-15',
    releaseInFirstCell: true,
    nextReleaseVisible: false,
  };
  expect(result).toEqual({ before: week, after: week, errors: [] });
});
