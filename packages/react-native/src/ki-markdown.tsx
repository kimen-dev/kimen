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
import { Fragment, lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';

import { plainText } from './ai-content.js';
import { DisclosureAction } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { conversationMarkdown } from './conversation-markers.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiMarkdownProps } from './generated/ki-markdown.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { KiDivider } from './ki-divider.js';
import { markdownBlockText } from './markdown-block-text.js';
import { navigateNative } from './navigation.js';
import { separatorBoundary } from './separator-paint.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiMarkdownProps } from './generated/ki-markdown.js';

const unorderedMarker = '•';
const headings = ['heading-2', 'heading-1', 'title-2', 'title-2', 'title-1', 'title-1'] as const;

const MarkdownNote = lazy(async () => ({ default: (await import('./ki-note.js')).KiNote }));
const MarkdownCode = lazy(async () => ({
  default: (await import('./markdown-code.js')).MarkdownCode,
}));

interface InlineRun {
  node: ReactNode;
  link?: { href: string; label: string };
}

type TextSemantics = Pick<TextProps, 'role' | 'accessibilityRole' | 'accessibilityLabel'>;

function withColumn(column: string | undefined, text: string): string {
  return [column, text].filter(Boolean).join(': ');
}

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
  const { route } = context;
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

  function inline(runs: readonly MarkdownInline[]): InlineRun[] {
    return runs.flatMap((run, index): InlineRun[] => {
      switch (run.type) {
        case 'br':
          return [{ node: '\n' }];
        case 'literal':
          return [{ node: run.text }];
        case 'codespan':
          return [
            {
              node: (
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
              ),
            },
          ];
        case 'strong':
        case 'del':
        case 'em': {
          const style: TextStyle =
            run.type === 'strong'
              ? { fontWeight: semibold }
              : run.type === 'del'
                ? { textDecorationLine: 'line-through' }
                : { fontStyle: 'italic' };
          return inline(run.tokens).map((part, nested) => ({
            ...part,
            node: (
              <Text key={[index, nested].join(':')} style={style}>
                {part.node}
              </Text>
            ),
          }));
        }
        case 'image': {
          const alt = inlinePlainText(run.tokens);
          const uri = allowImages ? markdownNativeUrl(run.href, allowedOrigins) : undefined;
          return [
            {
              node: uri ? (
                <MarkdownImage
                  key={`${String(index)}:${uri}`}
                  uri={uri}
                  alt={alt}
                  size={imageSize}
                />
              ) : (
                alt
              ),
            },
          ];
        }
        case 'link': {
          const node = (
            <Fragment key={index}>{inline(run.tokens).map((part) => part.node)}</Fragment>
          );
          const href = markdownNativeUrl(run.href, allowedOrigins);
          return [href ? { node, link: { href, label: inlinePlainText(run.tokens) } } : { node }];
        }
        default:
          return [{ node: decodeMarkdownText(run.text) }];
      }
    });
  }

  function prose(
    runs: readonly MarkdownInline[],
    style: TextStyle,
    semantics?: TextSemantics,
    column?: string,
  ) {
    const parts = inline(runs);
    const heading = semantics?.accessibilityRole === 'header' || semantics?.role === 'heading';
    if (!parts.some(({ link }) => link))
      return (
        <Text {...(semantics && passiveAccessibility())} {...semantics} style={style}>
          {parts.map(({ node }) => node)}
        </Text>
      );

    // Native attributed spans do not own a keyboard focus target. Flow the actual
    // link controls beside text runs so every link has a host that can paint focus.
    const children: ReactNode[] = [];
    let buffer: ReactNode[] = [];
    function flushText() {
      if (!buffer.length) return;
      children.push(
        <Text
          key={children.length}
          accessibilityElementsHidden={heading}
          importantForAccessibility={heading ? 'no-hide-descendants' : undefined}
          style={{ ...style, flexShrink: 1 }}
        >
          {buffer}
        </Text>,
      );
      buffer = [];
    }
    for (const { node, link } of parts) {
      if (!link) {
        buffer.push(node);
        continue;
      }
      flushText();
      const { href, label } = link;
      children.push(
        <DisclosureAction
          key={children.length}
          role="link"
          label={withColumn(column, label)}
          onActivate={() => {
            navigateNative(href, route);
          }}
          style={{ flexShrink: 1, borderRadius: tokens['ki-link-radius'] }}
        >
          <Text style={{ ...style, color: tokens['ki-link-fg'], textDecorationLine: 'underline' }}>
            {node}
          </Text>
        </DisclosureAction>,
      );
    }
    flushText();
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' }}>
        {heading && (
          <Text
            {...passiveAccessibility()}
            {...semantics}
            pointerEvents="none"
            style={{
              ...style,
              position: 'absolute',
              inset: tokens['ki-layout-spacing-zero'],
              color: tokens['ki-surface-transparent'],
            }}
          >
            {inlinePlainText(runs)}
          </Text>
        )}
        {children}
      </View>
    );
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
          <Suspense
            fallback={
              <Text
                style={{
                  ...body,
                  fontFamily: tokens['ki-typography-family-mono'],
                  backgroundColor: mutedFill,
                }}
              >
                {text}
              </Text>
            }
          >
            <MarkdownCode language={language} source={text} writeClipboard={writeClipboard} />
          </Suspense>
        );
      }
      case 'heading': {
        const role = headings[headingLevel(block.depth, headingOffset) - 1] ?? headings[0];
        return prose(
          block.tokens,
          {
            ...typography[role],
            color: ink,
            fontWeight: semibold,
            fontFamily: tokens['ki-markdown-heading-family'],
          },
          { accessibilityRole: 'header' },
        );
      }
      case 'paragraph':
        return prose(block.tokens, body);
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
          <Suspense fallback={<Text style={body}>{markdownBlockText(block)}</Text>}>
            <MarkdownNote tone={block.tone}>
              <View style={{ gap }}>{renderBlocks(block.tokens)}</View>
            </MarkdownNote>
          </Suspense>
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
      case 'table': {
        const columns = block.header.map(inlinePlainText);
        return (
          <ScrollView horizontal>
            <View role="table">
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
                      const header = rowIndex === 0;
                      const runs = row[column] ?? [];
                      const title = columns[column] ?? '';
                      const columnName = title === '' ? undefined : title;
                      // An empty heading clears Android's previous content description.
                      const label = header
                        ? title
                        : columnName && withColumn(columnName, inlinePlainText(runs));
                      const role = header ? 'heading' : 'cell';
                      const alignment = block.align[column];
                      const textAlign =
                        alignment === 'center'
                          ? 'center'
                          : (alignment === 'right') === (direction === 'ltr')
                            ? 'right'
                            : 'left';
                      return (
                        <View
                          key={column}
                          style={{
                            width: cellWidth,
                            paddingHorizontal: gap,
                            paddingVertical: listGap,
                          }}
                        >
                          {prose(
                            runs,
                            {
                              ...body,
                              color: rowIndex === 0 ? mutedInk : ink,
                              fontWeight: rowIndex === 0 ? semibold : undefined,
                              textAlign,
                            },
                            { role, accessibilityLabel: label },
                            header ? undefined : columnName,
                          )}
                        </View>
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
  }

  return (
    <View style={{ direction, gap, backgroundColor: tokens['ki-markdown-bg'] }}>
      {renderBlocks(blocks)}
    </View>
  );
}

(KiMarkdown as unknown as Record<symbol, boolean>)[conversationMarkdown] = true;
