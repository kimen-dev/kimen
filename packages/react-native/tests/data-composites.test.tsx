// @spec:305-react-native-data-composites
import { expect, it, jest } from '@jest/globals';
import { KiChart } from '@kimen/react-native/ki-chart';
import { KiTable, KiTableContent } from '@kimen/react-native/ki-table';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';
import { tokens as table } from '@kimen/react-native/theme/onmars/ki-table';
import { fireEvent, screen } from '@testing-library/react-native';
import * as Native from 'react-native';
import { renderData } from './data-support.js';
import { styles } from './support.js';

const revenue = { month: 'April', revenue: 52, kind: 'Actual' };
const forecast = { month: 'April', revenue: 71, kind: 'Forecast' };

it('S1 sends one datum when the reader activates chart data using Accessibility Tap', async () => {
  jest.replaceProperty(Native.Platform, 'OS', 'ios');
  const onKiSelect = jest.fn();
  await renderData(
    <KiChart
      type="bar"
      heading="Revenue"
      description="Monthly revenue"
      x={{ field: 'month', type: 'nominal' }}
      y={{ field: 'revenue', type: 'quantitative' }}
      color={{ field: 'kind' }}
      data={{ rows: [revenue, forecast] }}
      onKiSelect={onKiSelect}
    />,
    [chart],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  await fireEvent(screen.getByRole('button', { name: 'April, Forecast 71' }), 'accessibilityTap');
  expect(onKiSelect).toHaveBeenCalledTimes(1);
  expect(onKiSelect).toHaveBeenCalledWith({
    datum: forecast,
    category: 'April',
    series: 'Forecast',
    value: 71,
  });
});

it('S2 sends one selection update when the reader activates a table checkbox', async () => {
  jest.replaceProperty(Native.Platform, 'OS', 'ios');
  const onKiSelectionChange = jest.fn();
  await renderData(
    <KiTable selectable onKiSelectionChange={onKiSelectionChange}>
      <KiTableContent
        columns={[{ label: 'Service', rowHeader: true }]}
        rows={[{ dataKey: 'billing', cells: ['Billing API'] }]}
      />
    </KiTable>,
    [table],
  );
  const choice = screen.getByRole('checkbox', { name: 'Select Billing API' });
  await fireEvent(choice, 'accessibilityTap');
  expect(choice).toBeChecked();
  expect(onKiSelectionChange).toHaveBeenCalledTimes(1);
  expect(onKiSelectionChange).toHaveBeenCalledWith({ keys: ['billing'] });
});

it('S3 leaves large header and record text free to wrap without line limits', async () => {
  jest
    .spyOn(Native, 'useWindowDimensions')
    .mockReturnValue({ width: 320, height: 640, fontScale: 2, scale: 2 });
  const label = 'Service responsible for recurring billing transactions';
  const record = 'Billing API for all scheduled renewal requests';
  await renderData(
    <KiTable selectable>
      <KiTableContent
        columns={[{ label, sortKey: 'service', rowHeader: true }]}
        rows={[{ dataKey: 'billing', cells: [record] }]}
      />
    </KiTable>,
    [table],
  );
  const header = screen.getByText(label);
  expect(header.props.numberOfLines).toBeUndefined();
  expect(header.props.allowFontScaling).not.toBe(false);
  expect(styles(header).flexShrink).toBe(1);
  expect(screen.getByText(record).props.numberOfLines).toBeUndefined();
});
