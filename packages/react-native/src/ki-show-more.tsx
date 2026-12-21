import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';
import { disclosureCodeLineCount, disclosureLineLimit } from '#kimen-shared/ki-show-more-expansion';
import { useId, useLayoutEffect, useState } from 'react';
import { LayoutAnimation, ScrollView, Text, View } from 'react-native';

import { codeTextStyle, useCodeScroll } from './code-frame.js';
import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiShowMoreProps } from './generated/ki-show-more.js';
import { resolveKiShowMoreProps } from './generated/ki-show-more.js';
import { useLocalizer } from './locale-text.js';
import { overlayTextRuns } from './overlay-text.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

export type { KiShowMoreProps, KiShowMoreToggleDetail } from './generated/ki-show-more.js';

const defaults = resolveKiShowMoreProps({});

export function KiShowMore(props: KiShowMoreProps) {
  const {
    allLinesLabel,
    children,
    codePreviewLabel,
    lessLabel,
    lines,
    moreLabel,
    onKiToggle,
    open: requested,
    provided,
    variant,
    testID,
  } = resolveKiShowMoreProps(props);
  const localized = useLocalizer('ki-show-more');
  const { tokens, direction, reducedMotion, increasedContrast } = useComponentTheme('ki-show-more');
  const scroll = useCodeScroll(tokens);
  const [open, setOpen] = useOverlayValue(requested, provided.open);
  const [toggle, reportToggle] = useState<boolean>();
  const [textLines, setTextLines] = useState(0);
  const bodyId = useId();
  const code = variant === 'code';
  const limit = disclosureLineLimit(lines, variant);
  const runs = overlayTextRuns(children);
  const prose = runs.map((run) => (typeof run === 'string' ? run : run.node));
  const codeText = runs.filter((run) => typeof run === 'string').join('');
  const lineCount = code ? disclosureCodeLineCount(codeText) : textLines;
  const visibleCode = open ? codeText : codeText.split(/\r?\n/u).slice(0, limit).join('\n');
  const overflows = lineCount > limit;
  const label = open
    ? localized('lessLabel', lessLabel)
    : code
      ? (localized('allLinesLabel', allLinesLabel) || defaults.allLinesLabel).replaceAll(
          '{count}',
          String(lineCount),
        )
      : localized('moreLabel', moreLabel);
  const text = {
    color: tokens['ki-show-more-content-fg'],
    fontFamily: tokens[code ? 'ki-typography-family-mono' : 'ki-typography-family-body'],
    fontSize: tokens['ki-typography-size-body'],
    lineHeight: tokens[code ? 'ki-show-more-code-line-height' : 'ki-show-more-content-line-height'],
  };
  const measureStyle = {
    ...text,
    position: 'absolute' as const,
    opacity: tokens['ki-layout-spacing-zero'],
    start: tokens['ki-layout-spacing-zero'],
    end: tokens['ki-layout-spacing-zero'],
  };

  useLayoutEffect(() => {
    if (toggle !== undefined) {
      reportToggle(undefined);
      onKiToggle?.({ open: toggle });
    }
  }, [onKiToggle, toggle]);

  return (
    <View testID={testID} style={{ direction, gap: tokens['ki-show-more-control-gap'] }}>
      {!code && (
        <Text
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={measureStyle}
          onTextLayout={({ nativeEvent }) => {
            setTextLines(nativeEvent.lines.length);
          }}
        >
          {prose}
        </Text>
      )}
      {code ? (
        <ScrollView
          {...scroll}
          horizontal
          accessibilityLabel={
            localized('codePreviewLabel', codePreviewLabel) || defaults.codePreviewLabel
          }
          accessible={false}
          role="region"
          style={[
            scroll.style,
            {
              backgroundColor: tokens['ki-code-bg'],
              borderColor: tokens[increasedContrast ? 'ki-outline-strong' : 'ki-code-border'],
              borderWidth: tokens['ki-code-border-width'],
              borderRadius: tokens['ki-code-radius'],
            },
          ]}
          contentContainerStyle={{
            paddingHorizontal: tokens['ki-code-padding'],
            paddingVertical: tokens['ki-layout-spacing-md'],
          }}
        >
          <Text
            nativeID={bodyId}
            accessible
            style={{
              ...codeTextStyle(tokens),
              color: text.color,
              lineHeight: tokens['ki-show-more-code-line-height'],
            }}
          >
            {visibleCode}
          </Text>
        </ScrollView>
      ) : (
        <Text nativeID={bodyId} numberOfLines={open ? undefined : limit} style={text}>
          {prose}
        </Text>
      )}
      {overflows && (
        <CompositeAction
          label={label}
          accessibilityState={{ expanded: open }}
          paint={{ fill: tokens['ki-surface-s0'], ink: text.color }}
          onActivate={() => {
            if (!reducedMotion)
              LayoutAnimation.configureNext({
                duration: tokens['ki-motion-duration-fast'],
                update: { type: LayoutAnimation.Types.easeInEaseOut },
              });
            setOpen(!open);
            reportToggle(!open);
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          {(ink) => (
            <>
              <Text style={{ ...text, color: ink, flexShrink: 1 }}>{label}</Text>
              <DecorativeGlyph
                name={open ? 'chevron-up' : 'chevron-down'}
                size={tokens['ki-control-size-xs']}
                ink={ink}
                strokeWidth={tokens['ki-glyph-stroke-width']}
              />
            </>
          )}
        </CompositeAction>
      )}
    </View>
  );
}
