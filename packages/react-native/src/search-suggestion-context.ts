import { createContext } from 'react';

interface SearchSuggestionContext {
  readonly fullscreen: boolean;
  readonly query: string;
  readonly highlight: boolean;
  readonly active: () => boolean;
  readonly removeLabel: string;
  readonly run: (value: string) => void;
  readonly remove: (value: string) => void;
}

export const SearchSuggestionOwner = createContext<SearchSuggestionContext | null>(null);
