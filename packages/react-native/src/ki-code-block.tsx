import { resolveHighlights } from '#kimen-shared/ki-code-block-behavior';
import type { ReactElement } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';

import { plainText } from './ai-content.js';
import { passiveAccessibility } from './ai-passive-focus.js';
import { codeTextStyle, useCodeScroll } from './code-frame.js';
import { resolveKiCodeBlockProps } from './generated/ki-code-block.js';
import type { KiCodeBlockProps } from './generated/ki-code-block.js';
import { KiCopyButton } from './ki-copy-button.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCodeBlockProps } from './generated/ki-code-block.js';

const defaults = resolveKiCodeBlockProps({});

export function KiCodeBlock(props: KiCodeBlockProps): ReactElement {
  const resolved = resolveKiCodeBlockProps(props);
  const { tokens, typography, direction } = useComponentTheme('ki-code-block');
  const scroll = useCodeScroll(tokens);
  const source = plainText(resolved.children);
  const lines = source.replaceAll(/\r\n?/gu, '\n').split('\n');
  const metadata = [resolved.language?.trim(), resolved.filename?.trim()]
    .filter(Boolean)
    .join(' · ');
  const fallback = resolved.label?.trim() ?? '';
  const caption = metadata || (fallback === '' ? defaults.label : fallback);
  const ranges = resolveHighlights(resolved.highlight, lines.length);
  const highlights = ranges.map(({ start, end }) =>
    start === end ? String(start) : [start, end].join('–'),
  );
  const codeStyle = codeTextStyle(tokens);
  const padding = tokens['ki-code-padding'];
  let rangeIndex = 0;
  let range = ranges[rangeIndex];

  return (
    <View
      style={{
        direction,
        backgroundColor: tokens['ki-code-bg'],
        borderColor: tokens['ki-code-border'],
        borderWidth: tokens['ki-code-border-width'],
        borderRadius: tokens['ki-code-radius'],
      }}
    >
      {(!resolved.headerHidden || resolved.copyable) && (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: resolved.headerHidden ? 'flex-end' : 'space-between',
            gap: tokens['ki-layout-spacing-xs'],
            padding: tokens['ki-code-header-padding'],
          }}
        >
          {!resolved.headerHidden && (
            <Text
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                ...typography['caption-1'],
                color: tokens['ki-code-header-fg'],
                flexShrink: 1,
              }}
            >
              {caption}
            </Text>
          )}
          {resolved.copyable && (
            <KiCopyButton
              label={resolved.copyLabel}
              size="xs"
              value={source}
              copiedLabel={resolved.copiedLabel}
              copyErrorLabel={resolved.copyErrorLabel}
              {...(resolved.onKiCopy ? { onKiCopy: resolved.onKiCopy } : {})}
              {...(resolved.onKiCopyError ? { onKiCopyError: resolved.onKiCopyError } : {})}
              {...(resolved.writeClipboard ? { writeClipboard: resolved.writeClipboard } : {})}
            />
          )}
        </View>
      )}
      <ScrollView {...scroll} horizontal={!resolved.wrap}>
        <View
          {...passiveAccessibility()}
          accessibilityRole="text"
          accessibilityLabel={caption}
          accessibilityHint={
            highlights.length ? `${resolved.highlightLabel}: ${highlights.join(', ')}` : undefined
          }
          accessibilityValue={{ text: source }}
          style={{ paddingVertical: padding }}
        >
          {lines.map((text, index) => {
            const number = index + 1;
            if (range && number > range.end) range = ranges[++rangeIndex];
            const highlighted = range && number >= range.start;
            return (
              <View
                key={number}
                style={{
                  flexDirection: 'row',
                  paddingStart: padding,
                  paddingEnd: padding,
                  gap: padding,
                  backgroundColor: highlighted ? tokens['ki-code-highlight-bg'] : undefined,
                  borderStartWidth: tokens['ki-code-highlight-marker-width'],
                  borderStartColor: highlighted
                    ? tokens['ki-code-highlight-marker']
                    : tokens['ki-code-bg'],
                }}
              >
                {resolved.lineNumbers && (
                  <Text
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{ ...codeStyle, color: tokens['ki-code-line-number'] }}
                  >
                    {String(number).padStart(String(lines.length).length, ' ')}
                  </Text>
                )}
                <Text
                  style={{ ...codeStyle, flexShrink: resolved.wrap ? 1 : 0 }}
                  selectable={Platform.OS === 'ios'}
                >
                  {text || '\n'}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
