// @native:ki-suggestions
// @spec:117-ki-suggestions
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager } from 'react-native';
import { renderThemed, styles, themed } from './support.js';
import { KiSuggestions } from '@kimen/react-native/ki-suggestions';
import { KiSuggestion } from '@kimen/react-native/ki-suggestion';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiSuggestionsTokens } from '@kimen/react-native/theme/onmars/ki-suggestions';
import { tokens as KiSuggestionTokens } from '@kimen/react-native/theme/onmars/ki-suggestion';

const options = {
  groups: [
    KiButtonTokens,
    KiIconTokens,
    KiIconButtonTokens,
    KiSpinnerTokens,
    KiSuggestionsTokens,
    KiSuggestionTokens,
  ],
};

it('S1 S2 S3 S4 S9 S10 S11 S12 S14 owns composer changes only after an uncancelled native activation', async () => {
  const composer = { value: 'Existing draft', focus: jest.fn() };
  const onKiSelect = jest.fn<(detail: { text: string }) => false | undefined>();
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderThemed(
    <KiSuggestions label="Starters" {...{ composer, onKiSelect }}>
      <KiSuggestion>First</KiSuggestion>
      <KiSuggestion description="For release">Second</KiSuggestion>
    </KiSuggestions>,
    options,
  );
  expect(screen.getByRole('header', { name: 'Starters' })).toBeOnTheScreen();
  const group = screen.getByLabelText('Starters');
  expect(styles(group).direction).toBe('rtl');
  const buttons = screen.getAllByRole('button');
  expect(buttons.map((button) => button.props.accessibilityLabel)).toEqual(['First', 'Second']);
  expect(buttons[1]?.props.accessibilityHint).toBe('For release');
  expect(styles(screen.getByRole('button', { name: 'First' })).minHeight).toBe(44);
  await fireEvent(screen.getByRole('button', { name: 'First' }), 'accessibilityTap');
  expect(composer.value).toBe('Existing draft');
  expect(composer.focus).toHaveBeenCalledTimes(1);
  await view.rerender(
    themed(
      <KiSuggestions label="Starters" mode="fill" variant="cards" {...{ composer, onKiSelect }}>
        <KiSuggestion description="Details">Renamed</KiSuggestion>
      </KiSuggestions>,
      options,
    ),
  );
  expect(screen.getByText('Details')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Renamed' }));
  expect(composer.value).toBe('Renamed');
  expect(onKiSelect.mock.calls).toEqual([[{ text: 'First' }], [{ text: 'Renamed' }]]);
  onKiSelect.mockReturnValueOnce(false);
  composer.value = 'Draft';
  await fireEvent.press(screen.getByRole('button', { name: 'Renamed' }));
  expect(composer.value).toBe('Draft');
  expect(composer.focus).toHaveBeenCalledTimes(2);
});

it('S16 applies secondary hover fill and layer to chips authored in the group', async () => {
  await renderThemed(
    <KiSuggestions label="Starters">
      <KiSuggestion>Start here</KiSuggestion>
    </KiSuggestions>,
    options,
  );
  const chip = screen.getByRole('button', { name: 'Start here' });
  const rest = styles(chip).backgroundColor;
  const secondary = KiButtonTokens.select({});
  await fireEvent(chip, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(chip).backgroundColor).toBe(secondary['ki-button-secondary-neutral-hover-bg']);
  expect(
    chip.queryAll(
      (node) => styles(node).backgroundColor === secondary['ki-button-secondary-hover-overlay'],
    ).length,
  ).toBeGreaterThan(0);
  await fireEvent(chip, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(chip).backgroundColor).toBe(rest);
});

it('S14 uses two equal tracks in the available width and one full track when narrow', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  await renderThemed(
    <KiSuggestions variant="cards" label="Starters">
      <KiSuggestion>First</KiSuggestion>
      <KiSuggestion>Second</KiSuggestion>
    </KiSuggestions>,
    options,
  );
  const list = screen.getByLabelText('Starters');
  expect(list).toHaveProp('accessibilityRole', 'list');
  expect(list).not.toHaveProp('accessible', true);
  await fireEvent(list, 'layout', { nativeEvent: { layout: { width: 320, height: 100 } } });
  const first = () => styles(screen.getByRole('button', { name: 'First' }));
  const second = () => styles(screen.getByRole('button', { name: 'Second' }));
  expect(first().width).toBe(second().width);
  expect(Number(first().width)).toBeLessThan(160);
  expect(Number(first().width)).toBeGreaterThan(130);
  expect(Number(first().width) + Number(second().width) + Number(styles(list).gap)).toBe(320);
  expect(first().minHeight).toBeGreaterThanOrEqual(44);
  expect(second().minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(list, 'layout', { nativeEvent: { layout: { width: 180, height: 100 } } });
  expect(first().width).toBe(180);
  expect(second().width).toBe(180);
});

it('S14 gives each large-text starter a full available-width track', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 2 });
  await renderThemed(
    <KiSuggestions variant="cards" label="Starters">
      <KiSuggestion>First</KiSuggestion>
      <KiSuggestion>Second</KiSuggestion>
    </KiSuggestions>,
    options,
  );
  await fireEvent(screen.getByLabelText('Starters'), 'layout', {
    nativeEvent: { layout: { width: 360, height: 200 } },
  });
  expect(styles(screen.getByRole('button', { name: 'First' })).width).toBe(360);
  expect(styles(screen.getByRole('button', { name: 'Second' })).width).toBe(360);
});
