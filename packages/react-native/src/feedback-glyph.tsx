import type { ReactNode } from 'react';

import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';

export function FeedbackGlyph({
  name,
  size,
  color,
  children,
}: {
  name?: string | undefined;
  size: number;
  color: string;
  children?: ReactNode;
}) {
  return (
    <GlyphPresentationContext.Provider value={{ size, color }}>
      {children ?? (name && <KiIcon name={name} />)}
    </GlyphPresentationContext.Provider>
  );
}
