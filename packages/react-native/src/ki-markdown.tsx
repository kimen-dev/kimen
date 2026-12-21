import {
  decodeMarkdownText,
  headingLevel,
  inlinePlainText,
} from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownInline } from '#kimen-shared/ki-markdown-inline';
import { markdownCodeContent } from '#kimen-shared/ki-markdown-routing';
import { Fragment, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { TextStyle } from 'react-native';

import { passiveAccessibility } from './passive-focus.js';
import { conversationMarkdown } from './conversation-markers.js';
import { resolveKiMarkdownProps } from './generated/ki-markdown.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { KiDivider } from './ki-divider.js';
import { markdownAnnouncement, nativeMarkdownBlocks } from './markdown-announcement.js';
import { markdownBlockText, withColumn } from './markdown-block-text.js';
import type { InlineRun, TextSemantics } from './markdown-link-flow.js';
import { separatorBoundary } from './separator-paint.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiMarkdownProps } from './generated/ki-markdown.js';

const headings = ['heading-2', 'heading-1', 'title-2', 'title-2', 'title-1', 'title-1'] as const;
type HeadingContext = Partial<
  Record<
    (typeof headings)[number],
    {
      fontSize: number;
      lineHeight: number;
    }
  >
>;

const MarkdownNote = lazy(async () => ({ default: (await import('./ki-note.js')).KiNote }));
const MarkdownCode = lazy(async () => ({
  default: (await import('./markdown-code.js')).MarkdownCode,
}));

const MarkdownList = lazy(async () => ({
  default: (await import('./markdown-list.js')).MarkdownList,
}));

const MarkdownLinkFlow = lazy(async () => ({
  default: (await import('./markdown-link-flow.js')).MarkdownLinkFlow,
}));

const MarkdownImage = lazy(async () => ({
  default: (await import('./markdown-image.js')).MarkdownImage,
}));

export function KiMarkdown(props: KiMarkdownProps) {
  const options = resolveKiMarkdownProps(props);
  const { allowImages, headingOffset, allowedOrigins, writeClipboard } = options;
  const { direction, tokens, typography } = useComponentTheme('ki-markdown', 'ki-checkbox');
  const context = useThemeContext();
  const window = useWindowDimensions();
  const blocks = nativeMarkdownBlocks(options);
  const ink = tokens['ki-markdown-fg'];
  const headingContext = (
    tokens as typeof tokens & {
      'ki-markdown-heading-context'?: HeadingContext;
    }
  )['ki-markdown-heading-context'];
  const body = { ...typography['body-2'], color: ink };
  const semibold = tokens['ki-typography-weight-body-semibold'];
  const gap = tokens['ki-markdown-block-gap'];
  const listGap = tokens['ki-layout-spacing-xs'];
  const borderWidth = tokens['ki-outline-hairline-width'];
  const strongEdge = tokens['ki-text-high-em'];
  const mutedFill = tokens['ki-markdown-muted-bg'];
  const mutedInk = tokens['ki-markdown-muted-fg'];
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
          return [
            {
              node: allowImages ? (
                <Suspense key={`${String(index)}:${run.href}`} fallback={alt}>
                  <MarkdownImage
                    href={run.href}
                    alt={alt}
                    size={imageSize}
                    origins={allowedOrigins}
                  />
                </Suspense>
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
          return [{ node, link: { href: run.href, label: inlinePlainText(run.tokens) } }];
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
    const text = (
      <Text {...(semantics && passiveAccessibility())} {...semantics} style={style}>
        {parts.map(({ node }) => node)}
      </Text>
    );
    if (!parts.some(({ link }) => link)) return text;
    return (
      <Suspense fallback={text}>
        <MarkdownLinkFlow
          parts={parts}
          origins={allowedOrigins}
          style={style}
          semantics={semantics}
          column={column}
          headingText={heading ? inlinePlainText(runs) : undefined}
        />
      </Suspense>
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
            ...headingContext?.[role],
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
          <Suspense fallback={<Text style={body}>{markdownBlockText(block)}</Text>}>
            <MarkdownList block={block} body={body} renderBlocks={renderBlocks} />
          </Suspense>
        );
      case 'table': {
        const columns = block.header.map(inlinePlainText);
        return (
          <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
            <View role="table" style={{ flexGrow: 1, minWidth: cellWidth * block.header.length }}>
              {[block.header, ...block.rows].map((row, rowIndex) => (
                <View key={rowIndex}>
                  <View
                    role="row"
                    style={{
                      flexDirection: 'row',
                      backgroundColor: rowIndex === 0 ? mutedFill : undefined,
                    }}
                  >
                    {block.header.map((_, column) => {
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
                            minWidth: cellWidth,
                            flex: 1,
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
                  <View style={separatorBoundary(borderWidth, tokens['ki-outline-low-em'])} />
                </View>
              ))}
            </View>
          </ScrollView>
        );
      }
    }
  }

  return (
    <View
      testID={options.testID}
      style={{ direction, gap, backgroundColor: tokens['ki-markdown-bg'] }}
    >
      {renderBlocks(blocks)}
    </View>
  );
}

(KiMarkdown as unknown as Record<symbol, typeof markdownAnnouncement>)[conversationMarkdown] =
  markdownAnnouncement;
