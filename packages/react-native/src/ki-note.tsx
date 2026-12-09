import { noteGlyph } from '#kimen-shared/ki-note-icons';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { resolveKiNoteProps } from './generated/ki-note.js';
import type { KiNoteProps } from './generated/ki-note.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiNoteProps } from './generated/ki-note.js';

/** Displays a themed explanation with optional decorative artwork. */
export function KiNote(props: KiNoteProps): ReactElement {
  const { children, icon, iconSlot, size, tone, testID } = resolveKiNoteProps(props);
  const { boldText, direction, tokens } = useComponentTheme('ki-note');
  const paint =
    tone !== 'neutral' && ['primary', 'info', 'success', 'warning', 'danger'].includes(tone)
      ? (`${tone}-` as const)
      : '';
  const step = size === 'sm' ? 'sm-' : '';
  const extent = tokens[`ki-note-${step}icon-size`];
  const ink = tokens[`ki-note-${paint}icon`];

  return (
    <View
      testID={testID}
      accessible={false}
      focusable={false}
      style={{
        direction,
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: tokens[`ki-note-${paint}bg`],
        borderRadius: tokens['ki-note-radius'],
        gap: tokens['ki-note-gap'],
        paddingBlock: tokens[`ki-note-${step}padding-block`],
        paddingInline: tokens[`ki-note-${step}padding-inline`],
      }}
    >
      {icon && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          focusable={false}
          pointerEvents="none"
          style={{ marginBlockStart: tokens[`ki-note-${step}icon-offset`] }}
        >
          <GlyphPresentationContext.Provider value={{ size: extent, color: ink }}>
            {iconSlot != null ? (
              <OverlayContent style={{ color: ink }}>{iconSlot}</OverlayContent>
            ) : (
              <Svg width={extent} height={extent} viewBox="0 0 24 24" fill="none">
                <Path
                  d={noteGlyph(tone)}
                  stroke={ink}
                  strokeWidth={tokens['ki-glyph-stroke-width']}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            )}
          </GlyphPresentationContext.Provider>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <OverlayContent
          style={{
            color: tokens[`ki-note-${paint}fg`],
            fontFamily: tokens['ki-note-font-family'],
            fontSize: tokens[`ki-note-${step}font-size`],
            lineHeight: tokens[`ki-note-${step}line-height`],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : size === 'sm'
                ? undefined
                : tokens['ki-typography-weight-body-normal'],
          }}
        >
          {children}
        </OverlayContent>
      </View>
    </View>
  );
}
