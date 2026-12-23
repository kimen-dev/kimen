import '#kimen-glyph/trending-down';
import '#kimen-glyph/trending-up';

import {
  deltaPresentation,
  formatStatNumber,
  statNumber,
} from '#kimen-shared/ki-stat-presentation';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { accessibleGraphic } from './accessible-graphic.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiStatProps } from './generated/ki-stat.js';
import { useLocalizer } from './locale-text.js';
import type { KiStatProps } from './generated/ki-stat.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiStatProps } from './generated/ki-stat.js';

/** Presents a metric and speaks the change in words alongside the reading. */
export function KiStat(props: KiStatProps): ReactElement {
  const {
    chart,
    delta,
    deltaFormat,
    deltaLabel,
    direction,
    downLabel,
    format,
    label,
    lang,
    unit,
    upLabel,
    value,
    testID,
  } = resolveKiStatProps(props);
  const localized = useLocalizer('ki-stat');
  const theme = useComponentTheme('ki-stat');
  const { boldText, tokens } = theme;
  const reading = formatStatNumber(value, lang, unit, format);
  const amount = reading && formatStatNumber(delta, lang, unit, deltaFormat ?? format, true);
  // Text that is not one number says nothing about which way it moved.
  const change = statNumber(delta) ?? 0;
  const comparison = amount ? deltaPresentation(change, direction) : undefined;
  const reference = comparison ? deltaLabel?.trim() : undefined;
  const trend = !comparison?.icon
    ? undefined
    : comparison.icon === 'trending-up'
      ? localized('upLabel', upLabel)
      : localized('downLabel', downLabel);
  const phrase = [label.trim(), reading, [trend, amount, reference].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');
  const emphasis = tokens['ki-stat-emphasis-weight'];
  const gap = tokens['ki-stat-gap'] * tokens['ki-density-space-scale'];
  const labelStyle = {
    color: tokens['ki-stat-label-fg'],
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-stat-label-size'],
    lineHeight: tokens['ki-stat-label-line-height'],
    fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : undefined,
  };
  const comparisonStyle = {
    ...labelStyle,
    fontSize: tokens['ki-stat-delta-size'],
    lineHeight: tokens['ki-stat-delta-line-height'],
  };
  const deltaInk = tokens[`ki-stat-delta-${comparison?.tone ?? 'neutral'}-fg`];

  return (
    <View
      testID={testID}
      style={{
        direction: theme.direction,
        padding: tokens['ki-stat-padding'] * tokens['ki-density-space-scale'],
        backgroundColor: tokens['ki-stat-bg'],
        borderWidth: tokens['ki-stat-border-width'],
        borderColor: tokens['ki-stat-border'],
        borderRadius: tokens['ki-stat-radius'],
        gap,
      }}
    >
      {!!phrase && (
        <View {...accessibleGraphic(phrase)} accessibilityRole="text">
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {!!label.trim() && (
              <Text allowFontScaling style={labelStyle}>
                {label.trim()}
              </Text>
            )}
            {!!reading && (
              <Text
                allowFontScaling
                style={{
                  color: tokens['ki-stat-value-fg'],
                  fontFamily: tokens['ki-stat-value-font-family'],
                  fontSize: tokens['ki-stat-value-size'],
                  fontWeight: emphasis,
                  lineHeight: tokens['ki-stat-value-line-height'],
                  letterSpacing: tokens['ki-stat-value-letter-spacing'],
                }}
              >
                {reading}
              </Text>
            )}
            {comparison && (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'baseline',
                  gap,
                  marginBlockStart: gap,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexShrink: 1,
                    gap: tokens['ki-stat-trend-gap'],
                  }}
                >
                  {comparison.icon && (
                    <DecorativeGlyph
                      name={comparison.icon}
                      size={tokens['ki-stat-trend-size']}
                      ink={deltaInk}
                      strokeWidth={tokens['ki-glyph-stroke-width']}
                    />
                  )}
                  <Text
                    allowFontScaling
                    style={{
                      ...comparisonStyle,
                      color: deltaInk,
                      fontWeight: emphasis,
                      flexShrink: 1,
                    }}
                  >
                    {amount}
                  </Text>
                </View>
                {!!reference && (
                  <Text allowFontScaling style={comparisonStyle}>
                    {reference}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>
      )}
      <OverlayContent style={labelStyle}>{chart}</OverlayContent>
    </View>
  );
}
