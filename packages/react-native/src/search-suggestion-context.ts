import { createContext } from 'react';

interface SearchSuggestionContext {
  readonly fullscreen: boolean;
  readonly query: string;
  readonly highlight: boolean;
  readonly removeLabel: string;
  readonly run: (value: string) => void;
  readonly acceptRemoval: (value: string) => boolean;
}

export const SearchSuggestionOwner = createContext<SearchSuggestionContext | null>(null);
