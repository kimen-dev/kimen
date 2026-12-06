// @spec:003-ki-input
// @spec:004-ki-textarea
// @spec:005-ki-select
// @spec:091-ki-number-input
// @spec:108-ki-time-input
// @spec:124-ki-date-picker
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiNumberInput } from '@kimen/react-native/ki-number-input';
import { KiSelect } from '@kimen/react-native/ki-select';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as date } from '@kimen/react-native/theme/onmars/ki-date-picker';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as number } from '@kimen/react-native/theme/onmars/ki-number-input';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { tokens as time } from '@kimen/react-native/theme/onmars/ki-time-input';
import { renderThemed } from './support.js';

const groups = [calendar, date, input, number, select, textarea, time];
const fields = [KiDatePicker, KiInput, KiNumberInput, KiSelect, KiTextarea, KiTimeInput];

it.each(fields)(
  'keeps the visible disabled %p field label associated with its state',
  async (Field) => {
    const view = await renderThemed(<Field label="Unavailable" disabled />, { groups });
    expect(screen.getByText('Unavailable')).toBeVisible();
    expect(screen.getByText('Unavailable')).toHaveProp('accessibilityState', { disabled: true });
    await view.unmount();
    await renderThemed(<Field label="Available" />, { groups });
    expect(screen.getByText('Available')).not.toHaveProp('accessibilityState', { disabled: true });
  },
);
