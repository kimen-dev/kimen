// @native:ki-suggestion
// @spec:117-ki-suggestions
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { renderThemed, styles, themed } from './support.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { KiSuggestion } from '@kimen/react-native/ki-suggestion';
import { KiSuggestions } from '@kimen/react-native/ki-suggestions';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiSuggestionTokens } from '@kimen/react-native/theme/onmars/ki-suggestion';
import { tokens as KiSuggestionsTokens } from '@kimen/react-native/theme/onmars/ki-suggestions';

const options = {
  groups: [
    KiButtonTokens,
    KiIconTokens,
    KiIconButtonTokens,
    KiSpinnerTokens,
    KiSuggestionTokens,
    KiSuggestionsTokens,
  ],
};

it('S1 S2 S3 S4 S9 S10 S11 S12 exposes titles and hints in reading order and activates the current title', async () => {
  const composer = { value: 'Before', focus: jest.fn() };
  const onKiSelect = jest
    .fn<(detail: { text: string }) => false | undefined>()
    .mockReturnValueOnce(false);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderThemed(
    <KiSuggestions mode="fill" label="Starters" {...{ composer, onKiSelect }}>
      <KiSuggestion description="Release changes">First</KiSuggestion>
      <KiSuggestion>Second</KiSuggestion>
    </KiSuggestions>,
    options,
  );
  expect(screen.getAllByRole('button').map((node) => node.props.accessibilityLabel)).toEqual([
    'First',
    'Second',
  ]);
  const first = screen.getByRole('button', { name: 'First' });
  expect(first.props.accessibilityHint).toBe('Release changes');
  expect(styles(first)).toMatchObject({ direction: 'rtl', minWidth: 44, minHeight: 44 });
  await fireEvent(first, 'accessibilityTap');
  expect(composer.value).toBe('Before');
  expect(composer.focus).not.toHaveBeenCalled();
  await view.rerender(
    themed(
      <KiSuggestions label="Starters" {...{ composer, onKiSelect }}>
        <KiSuggestion>Renamed</KiSuggestion>
      </KiSuggestions>,
      options,
    ),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Renamed' }));
  expect(composer.value).toBe('Before');
  expect(onKiSelect).toHaveBeenLastCalledWith({ text: 'Renamed' });
  expect(composer.focus).toHaveBeenCalledTimes(1);
});

it('S6 S7 S8 S13 S14 S15 styles a pressed card and suppresses its dip under reduced motion', async () => {
  const tree = (
    <KiSuggestions label="Suggestions" variant="cards">
      <KiSuggestion description="Details">Draft</KiSuggestion>
    </KiSuggestions>
  );
  const custom = {
    'ki-suggestion-card-bg': '#111111',
    'ki-suggestion-card-pressed-description-bg': '#112233',
  } as const;
  const view = await renderThemed(tree, { ...options, tokens: custom });
  const button = () => screen.getByRole('button', { name: 'Draft' });
  expect(styles(button()).backgroundColor).toBe('#111111');
  await fireEvent(button(), 'focus');
  expect(styles(button()).outlineWidth).toBeGreaterThan(0);
  await fireEvent(button(), 'pressIn');
  expect(styles(button()).transform).toEqual([{ scale: 0.98 }]);
  expect(styles(screen.getByText('Details')).backgroundColor).toBe('#112233');
  await fireEvent(button(), 'pressOut');
  await view.rerender(
    themed(tree, {
      ...options,
      theme: (input) =>
        selectNativeTheme({ ...input, reducedMotion: true, increasedContrast: true }),
    }),
  );
  await fireEvent(button(), 'pressIn');
  expect(styles(button()).transform).toBeUndefined();
});

it('S13 S16 uses the hover wash for a chip and hover description paint for a card', async () => {
  const sample = (variant: 'chips' | 'cards') => (
    <KiSuggestions label="Starters" variant={variant}>
      <KiSuggestion description="Sample description">Start here</KiSuggestion>
    </KiSuggestions>
  );
  const settings = {
    ...options,
    tokens: {
      'ki-suggestion-hover-bg': '#223344',
      'ki-suggestion-hover-overlay': '#334455',
      'ki-suggestion-card-hover-description-bg': '#445566',
      'ki-suggestion-card-hover-description-fg': '#556677',
    },
  };
  const view = await renderThemed(sample('chips'), settings);
  const chip = screen.getByRole('button', { name: 'Start here' });
  await fireEvent(chip, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(chip).backgroundColor).toBe('#223344');
  expect(
    chip.queryAll((node) => styles(node).backgroundColor === '#334455').length,
  ).toBeGreaterThan(0);
  await fireEvent(chip, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  await view.rerender(themed(sample('cards'), settings));
  await fireEvent(chip, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(screen.getByText('Sample description'))).toMatchObject({
    backgroundColor: '#445566',
    color: '#556677',
  });
});

it('S7 keeps the focused card boundary and indicator visible in increased contrast', async () => {
  await renderThemed(
    <KiSuggestions label="Suggestions" variant="cards">
      <KiSuggestion>Draft</KiSuggestion>
    </KiSuggestions>,
    {
      ...options,
      theme: increasedTheme,
    },
  );
  const button = screen.getByRole('button', { name: 'Draft' });
  await fireEvent(button, 'focus');
  const style = styles(button);
  const page = increasedTheme().tokens['ki-surface-base'];
  for (const ink of [style.borderColor, style.outlineColor]) {
    expect(formContrast(String(ink), String(style.backgroundColor), page)).toBeGreaterThanOrEqual(
      3,
    );
  }
});

it('S14 gives cards breathing room on both block edges', async () => {
  await renderThemed(
    <KiSuggestions variant="cards" label="Starters">
      <KiSuggestion description="Details">Draft</KiSuggestion>
    </KiSuggestions>,
    options,
  );
  const style = styles(screen.getByRole('button', { name: 'Draft' }));
  expect(style.paddingVertical).toBe(style.paddingHorizontal);
  expect(Number(style.paddingVertical)).toBeGreaterThan(2);
});
