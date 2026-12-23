// @native:ki-checkbox-group
// @spec:077-ki-checkbox-group

import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Text } from 'react-native';

import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiCheckboxGroup } from '@kimen/react-native/ki-checkbox-group';
import type { KiCheckboxGroupProps } from '@kimen/react-native/ki-checkbox-group';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-checkbox-group';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { fields, renderFields } from './fields-support.js';
import { hosts, state, styles } from './support.js';

const groups = [group, checkbox];
const regions = (props: Partial<KiCheckboxGroupProps> = {}) => (
  <KiCheckboxGroup label="Regions" helpText="Choose your regions" {...props}>
    <KiCheckbox value="eu" checked>
      Europe
    </KiCheckbox>
    <KiCheckbox value="am">Americas</KiCheckbox>
  </KiCheckboxGroup>
);
const europe = () => screen.getByRole('checkbox', { name: 'Europe' });
const americas = () => screen.getByRole('checkbox', { name: 'Americas' });

it('S1 S3 S4 keeps prechecked children when value is omitted and reports ordered changes', async () => {
  const change = jest.fn();
  await renderFields(regions({ onKiChange: change }), groups);
  expect(screen.getByRole('group', { name: 'Regions' })).toHaveProp(
    'accessibilityHint',
    'Choose your regions',
  );
  expect(state(europe()).checked).toBe(true);
  expect(state(americas()).checked).toBe(false);
  await fireEvent(americas(), 'accessibilityTap');
  expect(state(americas()).checked).toBe(true);
  expect(state(europe()).checked).toBe(true);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ value: ['eu', 'am'] });
});

it('S11 an explicit empty array clears a checked child and later host writes are silent', async () => {
  const change = jest.fn();
  const view = await renderFields(regions({ value: [], onKiChange: change }), groups);
  expect(state(europe()).checked).toBe(false);
  expect(state(americas()).checked).toBe(false);
  await view.rerender(fields(regions({ value: ['am'], onKiChange: change }), groups));
  expect(state(europe()).checked).toBe(false);
  expect(state(americas()).checked).toBe(true);
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(europe());
  expect(change).toHaveBeenCalledWith({ value: ['eu', 'am'] });
  expect(state(europe()).checked).toBe(false);
});

it('S2 S9 S10 S13 exposes option order and skips disabled options without losing selection', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderFields(
    regions({ orientation: 'horizontal', labelHidden: true }),
    groups,
    {
      tokens: { 'ki-checkbox-group-gap': 13 },
    },
  );
  const options = screen.getAllByRole('checkbox');
  expect(options).toEqual([europe(), americas()]);
  expect(options.every((option) => option.props.focusable)).toBe(true);
  expect(
    hosts('View').some((node) => {
      const style = styles(node);
      return style.flexDirection === 'row' && style.direction === 'rtl' && style.gap === 13;
    }),
  ).toBe(true);
  expect(screen.getByRole('group', { name: 'Regions' })).toBeOnTheScreen();
  expect(screen.queryByText('Regions')).toBeNull();
  await view.rerender(fields(regions({ disabled: true }), groups));
  expect(europe()).toHaveProp('focusable', false);
  expect(americas()).toHaveProp('focusable', false);
  expect(state(europe()).checked).toBe(true);
});

it('S7 exposes the authored range error after a user exceeds the maximum', async () => {
  await renderFields(regions({ max: 1, errorText: 'Choose at most one region.' }), groups);
  expect(screen.queryByText('Choose at most one region.')).toBeNull();
  await fireEvent.press(americas());
  expect(screen.getByText('Choose at most one region.')).toBeOnTheScreen();
  expect(screen.getByRole('group')).toHaveProp('accessibilityHint', 'Choose at most one region.');
});

it('S3 S11 accepts a controlled child write after the group has cached its selection', async () => {
  const activate = jest.fn();
  const change = jest.fn();
  const example = (controlled: boolean, checked: boolean) => (
    <KiCheckboxGroup label="Regions" onKiChange={change}>
      <KiCheckbox controlled={controlled} checked={checked} value="eu" onKiActivate={activate}>
        Europe
      </KiCheckbox>
    </KiCheckboxGroup>
  );
  const view = await renderFields(example(false, false), groups);
  await fireEvent.press(europe());
  expect(state(europe()).checked).toBe(true);
  expect(change).toHaveBeenCalledWith({ value: ['eu'] });
  activate.mockClear();

  await view.rerender(fields(example(true, true), groups));
  await fireEvent.press(europe());
  expect(activate).toHaveBeenCalledWith({ current: true, proposed: false });
  expect(state(europe()).checked).toBe(true);

  await view.rerender(fields(example(true, false), groups));
  expect(state(europe()).checked).toBe(false);
  expect(change).toHaveBeenCalledTimes(1);
});

it('S11 accepts a controlled child proposal through the explicit group value', async () => {
  const activate = jest.fn();
  const change = jest.fn();
  const example = (value: string[], checked: boolean) => (
    <KiCheckboxGroup label="Regions" value={value} onKiChange={change}>
      <KiCheckbox controlled checked={checked} value="eu" onKiActivate={activate}>
        Europe
      </KiCheckbox>
    </KiCheckboxGroup>
  );
  const view = await renderFields(example(['eu'], true), groups);
  await fireEvent.press(europe());
  expect(activate).toHaveBeenCalledWith({ current: true, proposed: false });

  await view.rerender(fields(example(['eu'], false), groups));
  expect(state(europe()).checked).toBe(true);
  await view.rerender(fields(example([], false), groups));
  expect(state(europe()).checked).toBe(false);
  expect(change).not.toHaveBeenCalled();
});

it('S14 S15 combines the authored question with the visible label and keeps options reachable', async () => {
  const question = 'Where do you ship?';
  const contents = (label: string) => (
    <>
      <Text accessibilityRole="header">{question}</Text>
      <KiCheckboxGroup label={label} questionLabel={question}>
        <KiCheckbox value="eu">Europe</KiCheckbox>
      </KiCheckboxGroup>
    </>
  );
  const view = await renderFields(contents(''), groups);
  expect(screen.getByRole('header', { name: question })).toBeOnTheScreen();
  expect(screen.getByRole('group', { name: question })).toBeOnTheScreen();
  await view.rerender(fields(contents('Pick all that apply'), groups));
  expect(screen.getByRole('group', { name: `${question} Pick all that apply` })).toBeOnTheScreen();
  expect(screen.getByText('Pick all that apply')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Europe' })).toBeEnabled();
});

it('S5 S6 S8 registers a single ordered group and restores its starting selection', async () => {
  const named = { name: 'region' };
  const childName = { name: 'ignored-child' };
  const form = await renderAuthoredForm(
    <KiCheckboxGroup {...named} label="Regions" min={1} errorText="Choose a region">
      <KiCheckbox {...childName} checked value="eu">
        Europe
      </KiCheckbox>
      <KiCheckbox {...childName} value="am">
        Americas
      </KiCheckbox>
      <KiCheckbox {...childName} checked value="ap" disabled>
        Asia Pacific
      </KiCheckbox>
    </KiCheckboxGroup>,
    groups,
  );
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Americas' }));
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { region: ['eu', 'am'] } });
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Europe' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Americas' }));
  form.submitted.mockClear();
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Regions: Choose a region' })).toBeTruthy();
  await form.reset();
  expect(await form.entries()).toEqual([['region', 'eu']]);
});

it('S4 submits each value once: under the group name, else under its own', async () => {
  const choices = (name?: string) => (
    <KiCheckboxGroup label="Regions" {...(name && { name })}>
      <KiCheckbox name="europe" value="eu" defaultChecked>
        Europe
      </KiCheckbox>
      <KiCheckbox value="am" defaultChecked>
        Americas
      </KiCheckbox>
    </KiCheckboxGroup>
  );
  const named = await renderAuthoredForm(choices('regions'), groups);
  expect(await named.entries()).toEqual([
    ['regions', 'eu'],
    ['regions', 'am'],
  ]);
  await screen.unmount();
  const unnamed = await renderAuthoredForm(choices(), groups);
  expect(await unnamed.entries()).toEqual([['europe', 'eu']]);
});
