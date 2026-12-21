import '#kimen-glyph/check';

import { inlinePlainText } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { passiveAccessibility } from './passive-focus.js';
import { useComponentTheme } from './theme-context.js';

const unorderedMarker = '•';

interface MarkdownListProps {
  block: Extract<MarkdownBlock, { type: 'list' }>;
  body: TextStyle;
  renderBlocks: (items: readonly MarkdownBlock[]) => ReactNode;
}

export function MarkdownList({ block, body, renderBlocks }: MarkdownListProps) {
  const { tokens } = useComponentTheme('ki-markdown', 'ki-checkbox');
  const listGap = tokens['ki-layout-spacing-xs'];
  const checkSize = tokens['ki-checkbox-control-size'];
  const checkBorder = tokens['ki-checkbox-border-width'];
  function taskMark(checked: boolean, label: string) {
    const rest = tokens[checked ? 'ki-checkbox-checked-rest-bg' : 'ki-checkbox-unchecked-rest-bg'];
    const check = tokens['ki-checkbox-checked-rest-fg'];
    return (
      <View
        {...passiveAccessibility()}
        accessibilityRole="checkbox"
        accessibilityLabel={label || undefined}
        accessibilityState={{ checked, disabled: true }}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          width: checkSize,
          height: checkSize,
          backgroundColor: rest,
          borderColor: checked
            ? tokens['ki-checkbox-checked-rest-border']
            : tokens['ki-checkbox-unchecked-rest-border'],
          borderWidth: checkBorder,
          borderRadius: tokens['ki-checkbox-radius'],
        }}
      >
        {checked && (
          <DecorativeGlyph
            name="check"
            size={checkSize - 2 * checkBorder}
            ink={check}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
        )}
      </View>
    );
  }

  return (
    <View role="list" style={{ gap: listGap }}>
      {block.items.map(({ checked, tokens: item }, index) => {
        const first = item[0];
        const label =
          first?.type === 'paragraph' || first?.type === 'heading'
            ? inlinePlainText(first.tokens)
            : '';
        return (
          <View
            key={index}
            role="listitem"
            style={{ flexDirection: 'row', alignItems: 'flex-start' }}
          >
            <View
              style={{
                minWidth: tokens['ki-markdown-list-indent'],
                alignItems: 'center',
                paddingEnd: listGap,
              }}
            >
              {checked === undefined ? (
                <Text style={body}>
                  {block.start === undefined ? unorderedMarker : `${String(block.start + index)}.`}
                </Text>
              ) : (
                taskMark(checked, label)
              )}
            </View>
            <View style={{ flex: 1, gap: listGap }}>{renderBlocks(item)}</View>
          </View>
        );
      })}
    </View>
  );
}
