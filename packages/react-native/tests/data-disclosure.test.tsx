import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { disclosureActions } from '../src/disclosure-actions.js';
import { dataView, renderData } from './data-support.js';
import { state } from './support.js';

async function exerciseDisclosure(name: string, content: string, role: 'text' | 'button') {
  const action = () => screen.getByRole('button', { name });
  const reply = (actionName: string) =>
    fireEvent(action(), 'accessibilityAction', { nativeEvent: { actionName } });
  const details = () =>
    role === 'text' ? screen.queryByText(content) : screen.queryByRole('button', { name: content });
  expect(action().props.accessibilityActions).toEqual([{ name: 'expand' }]);
  await reply('expand');
  await reply('expand');
  expect(details()).toBeOnTheScreen();
  expect(action().props.accessibilityActions).toEqual([{ name: 'collapse' }]);
  expect(state(action()).expanded).toBe(true);
  await reply('collapse');
  await reply('collapse');
  expect(details()).toBeNull();
  expect(state(action()).expanded).toBe(false);
}

it('S4 S9 opens and closes calendar overflow through explicit Android actions', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(
    <KiCalendar
      date="2026-11-18"
      locale="en-US"
      events={['One', 'Two', 'Three'].map((title) => ({ id: title, title, start: '2026-11-18' }))}
    />,
    [calendar],
  );
  await exerciseDisclosure('+1 more', 'Three, All day, November 18, 2026', 'button');
});

it('S5 opens and closes timeline details through explicit Android actions', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(<KiTimelineItem details="Release details">Deployment</KiTimelineItem>, [
    timeline,
  ]);
  await exerciseDisclosure('Details', 'Release details', 'text');
});

it('withholds expanded state and actions on the same Android control', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const control = (disabled = false) => (
    <KiIconButton label="Details" expanded disabled={disabled} onClick={() => undefined} />
  );
  const view = await renderData(control());
  const enabled = screen.getByRole('button', { name: 'Details' });
  expect(state(enabled).expanded).toBeUndefined();
  expect(enabled.props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Collapse Details' },
  ]);

  await view.rerender(dataView(control(true)));
  const button = screen.getByRole('button', { name: 'Details' });
  expect(button === enabled).toBe(true);
  expect(state(button)).toEqual({ disabled: true, busy: false });
  expect(button.props.accessibilityActions).toEqual([]);
});

it('only prepares Android disclosure props and reuses them for stable handlers', () => {
  const change = jest.fn<(open: boolean) => void>();
  jest.replaceProperty(Platform, 'OS', 'ios');
  expect(disclosureActions(false, false, change)).toBeUndefined();

  jest.replaceProperty(Platform, 'OS', 'android');
  expect(disclosureActions(false, true, change)).toBeUndefined();
  const expand = disclosureActions(false, false, change);
  const collapse = disclosureActions(true, false, change);
  expect(expand?.accessibilityActions).toEqual([{ name: 'expand' }]);
  expect(collapse?.accessibilityActions).toEqual([{ name: 'collapse' }]);
  expect(disclosureActions(false, false, change)).toBe(expand);
  expect(disclosureActions(true, false, change)).toBe(collapse);
});
