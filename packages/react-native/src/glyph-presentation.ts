import { createContext } from 'react';

interface GlyphPresentation {
  readonly size: number;
  readonly color: string;
}

export const GlyphPresentationContext = createContext<GlyphPresentation | null>(null);
