import '#kimen-glyph/check';

import {
  decodeMarkdownText,
  headingLevel,
  inlinePlainText,
  parseMarkdown,
} from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownInline } from '#kimen-shared/ki-markdown-inline';
import { markdownCodeContent, markdownSource } from '#kimen-shared/ki-markdown-routing';
import { absoluteHttpOrigin, offendingScheme } from '#kimen-shared/url-scheme';
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { TextStyle } from 'react-native';

import { plainText } from './ai-content.js';
import { passiveAccessibility } from './ai-passive-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiMarkdownProps } from './generated/ki-markdown.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { KiCodeBlock } from './ki-code-block.js';
import { KiDivider } from './ki-divider.js';
import { KiLink } from './ki-link.js';
import { KiNote } from './ki-note.js';
import { separatorBoundary } from './separator-paint.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiMarkdownProps } from './generated/ki-markdown.js';

const unorderedMarker = '•';
const headings = ['heading-2', 'heading-1', 'title-2', 'title-2', 'title-1', 'title-1'] as const;

function markdownNativeUrl(
  source: string,
  origins: readonly string[] | undefined,
): string | undefined {
  const url = decodeMarkdownText(source).trim();
  if (!url || offendingScheme(url) || url.startsWith('//') || url.includes('\\')) return;
  if (!/^[^/?#]*:/u.test(url)) return origins === undefined ? url : undefined;
  // Check an unambiguous authority before asking the platform for its origin.
  const absolute = /^(https?):\/\/([a-z\d._-]+|\[[\da-f:.]+\])(?::(\d{1,5}))?(?=[/?#]|$)/iu.exec(
    url,
  );
  if (!absolute || /[\p{Cc}\s]/u.test(url)) return;
  const [, scheme = '', host = '', port = ''] = absolute;
  const protocol = scheme.toLowerCase();
  const customPort = port && Number(port) !== (protocol === 'https' ? 443 : 80);
  const authority = `${protocol}://${host.toLowerCase()}${customPort ? ':' + String(Number(port)) : ''}`;
  const origin = absoluteHttpOrigin(authority);
  if (!origin || (origins !== undefined && !origins.includes(origin))) return;
  return authority + url.slice(absolute[0].length);
}

function MarkdownImage({ uri, alt, size }: { uri: string; alt: string; size: number }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    alt
  ) : (
    <Image
      {...(alt
        ? passiveAccessibility()
        : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' })}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt || undefined}
      source={{ uri }}
      resizeMode="contain"
      style={{ width: size, height: size }}
      onError={() => {
        setFailed(true);
      }}
    />
  );
}

export function KiMarkdown(props: KiMarkdownProps) {
  const {
    allowImages,
    children,
    headingOffset,
    srcText,
    streaming,
    allowedOrigins,
    writeClipboard,
  } = resolveKiMarkdownProps(props);
  const { direction, tokens, typography } = useComponentTheme('ki-markdown', 'ki-checkbox');
  const context = useThemeContext();
  const window = useWindowDimensions();
  const blocks = parseMarkdown(markdownSource(srcText, plainText(children)), streaming);
  const ink = tokens['ki-markdown-fg'];
  const body = { ...typography['body-2'], color: ink };
  const semibold = tokens['ki-typography-weight-body-semibold'];
  const gap = tokens['ki-markdown-block-gap'];
  const listGap = tokens['ki-layout-spacing-xs'];
  const borderWidth = tokens['ki-outline-hairline-width'];
  const strongEdge = tokens['ki-text-high-em'];
  const mutedFill = tokens['ki-markdown-muted-bg'];
  const mutedInk = tokens['ki-markdown-muted-fg'];
  const checkSize = tokens['ki-checkbox-control-size'];
  const checkBorder = tokens['ki-checkbox-border-width'];
  const cellWidth = tokens['ki-layout-spacing-21xl'] * Math.max(1, window.fontScale);
  const imageSize = Math.min(window.width, tokens['ki-layout-spacing-19xl']);

  function inline(runs: readonly MarkdownInline[]): ReactNode[] {
    return runs.map((run, index) => {
      switch (run.type) {
        case 'br':
          return '\n';
        case 'literal':
          return run.text;
        case 'codespan':
          return (
            <Text
              key={index}
              style={{
                color: tokens['ki-markdown-inline-code-fg'],
                backgroundColor: tokens['ki-markdown-inline-code-bg'],
                fontFamily: tokens['ki-typography-family-mono'],
                fontSize: tokens['ki-typography-size-caption-2'],
              }}
            >
              {run.text}
            </Text>
          );
        case 'strong':
        case 'del':
        case 'em': {
          const style: TextStyle =
            run.type === 'strong'
              ? { fontWeight: semibold }
              : run.type === 'del'
                ? { textDecorationLine: 'line-through' }
                : { fontStyle: 'italic' };
          return (
            <Text key={index} style={style}>
              {inline(run.tokens)}
            </Text>
          );
        }
        case 'image': {
          const alt = inlinePlainText(run.tokens);
          const uri = allowImages ? markdownNativeUrl(run.href, allowedOrigins) : undefined;
          return uri ? (
            <MarkdownImage key={`${String(index)}:${uri}`} uri={uri} alt={alt} size={imageSize} />
          ) : (
            alt
          );
        }
        case 'link': {
          const href = markdownNativeUrl(run.href, allowedOrigins);
          return href ? (
            <KiLink key={index} href={href} inline>
              {inline(run.tokens)}
            </KiLink>
          ) : (
            <Fragment key={index}>{inline(run.tokens)}</Fragment>
          );
        }
        default:
          return decodeMarkdownText(run.text);
      }
    });
  }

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
          borderColor: checked ? tokens['ki-checkbox-checked-rest-border'] : strongEdge,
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

  function renderBlocks(items: readonly MarkdownBlock[]) {
    return items.map((item, index) => (
      <Fragment key={`${String(index)}:${item.type}`}>{renderBlock(item)}</Fragment>
    ));
  }

  function renderBlock(block: MarkdownBlock): ReactNode {
    switch (block.type) {
      case 'code': {
        const { language, text } = markdownCodeContent(block);
        return (
          <KiCodeBlock
            language={language}
            copyable={Boolean(writeClipboard)}
            {...(writeClipboard ? { writeClipboard } : {})}
          >
            {text}
          </KiCodeBlock>
        );
      }
      case 'heading': {
        const role = headings[headingLevel(block.depth, headingOffset) - 1] ?? headings[0];
        return (
          <Text
            accessibilityRole="header"
            style={{
              ...typography[role],
              color: ink,
              fontWeight: semibold,
              fontFamily: tokens['ki-markdown-heading-family'],
            }}
          >
            {inline(block.tokens)}
          </Text>
        );
      }
      case 'paragraph':
        return <Text style={body}>{inline(block.tokens)}</Text>;
      case 'literal':
        return <Text style={body}>{block.raw}</Text>;
      case 'divider':
        return (
          <View {...passiveAccessibility()} role="separator">
            <Theme.Provider
              value={{
                ...context,
                value: {
                  ...context.value,
                  tokens: { ...context.value.tokens, 'ki-divider-color': strongEdge },
                },
              }}
            >
              <KiDivider />
            </Theme.Provider>
          </View>
        );
      case 'note':
        return (
          <KiNote tone={block.tone}>
            <View style={{ gap }}>{renderBlocks(block.tokens)}</View>
          </KiNote>
        );
      case 'blockquote':
        return (
          <View
            style={{
              gap,
              paddingStart: gap,
              backgroundColor: mutedFill,
              borderStartWidth: tokens['ki-focus-ring-width'],
              borderStartColor: strongEdge,
            }}
          >
            {renderBlocks(block.tokens)}
          </View>
        );
      case 'list':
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
                        {block.start === undefined
                          ? unorderedMarker
                          : `${String(block.start + index)}.`}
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
      case 'table':
        return (
          <ScrollView horizontal>
            <View role="grid">
              {[block.header, ...block.rows].map((row, rowIndex) => (
                <View key={rowIndex}>
                  <View
                    role="row"
                    style={{
                      flexDirection: 'row',
                      backgroundColor: rowIndex === 0 ? mutedFill : undefined,
                    }}
                  >
                    {Array.from({ length: block.header.length }, (_, column) => {
                      const alignment = block.align[column];
                      const textAlign =
                        alignment === 'center'
                          ? 'center'
                          : (alignment === 'right') === (direction === 'ltr')
                            ? 'right'
                            : 'left';
                      return (
                        <Text
                          key={column}
                          role={rowIndex === 0 ? 'heading' : undefined}
                          style={{
                            ...body,
                            color: rowIndex === 0 ? mutedInk : ink,
                            fontWeight: rowIndex === 0 ? semibold : undefined,
                            width: cellWidth,
                            paddingHorizontal: gap,
                            paddingVertical: listGap,
                            textAlign,
                          }}
                        >
                          {inline(row[column] ?? [])}
                        </Text>
                      );
                    })}
                  </View>
                  <View style={separatorBoundary(borderWidth, strongEdge)} />
                </View>
              ))}
            </View>
          </ScrollView>
        );
    }
  }

  return (
    <View style={{ direction, gap, backgroundColor: tokens['ki-markdown-bg'] }}>
      {renderBlocks(blocks)}
    </View>
  );
}
