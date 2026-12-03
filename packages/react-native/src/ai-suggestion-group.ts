import { createContext } from 'react';
import type { KiSuggestionsProps } from './generated/ki-suggestions.js';

interface SuggestionGroup {
  variant: NonNullable<KiSuggestionsProps['variant']>;
  select?: (text: string) => void;
}

export const SuggestionContext = createContext<SuggestionGroup>({ variant: 'chips' });
