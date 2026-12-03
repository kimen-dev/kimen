import { expect, it, vi } from 'vitest';
import { completeSuggestionSelection } from './ki-suggestions.behavior';

it('fills before focus, preserves the draft in send mode, and honors cancellation', () => {
  const values: string[] = [];
  const composer = { value: 'Draft', focus: vi.fn(() => values.push(composer.value)) };
  completeSuggestionSelection(composer, 'fill', 'Renamed', true);
  expect(composer.focus).not.toHaveBeenCalled();
  completeSuggestionSelection(composer, 'send', 'Renamed', false);
  completeSuggestionSelection(composer, 'fill', 'Renamed', false);
  expect(values).toEqual(['Draft', 'Renamed']);
});
