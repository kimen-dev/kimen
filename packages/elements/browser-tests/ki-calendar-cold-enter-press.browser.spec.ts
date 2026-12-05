// @spec:234-ki-calendar
import { it } from 'vitest';
import { assertCalendarActivationSurvivesRedraw } from './calendar-cold-press';

it('S9 S12 S13 keeps an event button mounted during a held enter activation', async () => {
  await assertCalendarActivationSurvivesRedraw('enter');
});
