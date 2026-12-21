import '#kimen-glyph/external-link';
import { useLocalizer } from './locale-text.js';
import { externalLinkHint } from './native-locale-defaults.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';

import { DisclosureAction } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { withColumn } from './markdown-block-text.js';
import { markdownNativeUrl } from './markdown-url.js';
import { navigateNative } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export interface InlineRun {
  node: ReactNode;
  link?: { href: string; label: string };
}

export type TextSemantics = Pick<TextProps, 'role' | 'accessibilityRole' | 'accessibilityLabel'>;

interface MarkdownLinkFlowProps {
  parts: readonly InlineRun[];
  origins: readonly string[] | undefined;
  style: TextStyle;
  semantics?: TextSemantics | undefined;
  column?: string | undefined;
  headingText?: string | undefined;
}

export function MarkdownLinkFlow({
  parts,
  origins,
  style,
  semantics,
  column,
  headingText,
}: MarkdownLinkFlowProps) {
  const { route } = useThemeContext();
  const { tokens, fontScale } = useComponentTheme();
  const text = useLocalizer('ki-markdown');
  const heading = headingText !== undefined;
  const runs = parts.map(({ node, link }) => ({
    node,
    label: link?.label,
    href: link && markdownNativeUrl(link.href, origins),
  }));
  if (!runs.some(({ href }) => href)) {
    return (
      <Text {...(semantics && passiveAccessibility())} {...semantics} style={style}>
        {parts.map(({ node }) => node)}
      </Text>
    );
  }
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
  for (const { node, label, href } of runs) {
    if (!href || label === undefined) {
      buffer.push(node);
      continue;
    }
    flushText();
    const external = /^https?:/u.test(href);
    children.push(
      <DisclosureAction
        key={children.length}
        role="link"
        label={withColumn(column, label)}
        hint={external ? text('externalLinkHint', externalLinkHint) : undefined}
        onActivate={() => {
          navigateNative(href, route);
        }}
        style={{
          flexShrink: 1,
          flexDirection: 'row',
          gap:
            (style.fontSize ?? tokens['ki-typography-size-body']) * tokens['ki-link-icon-gap'].em,
          borderRadius: tokens['ki-link-radius'],
        }}
      >
        <Text
          style={{
            ...style,
            color: tokens['ki-link-fg'],
            textDecorationLine: 'underline',
            flexShrink: 1,
          }}
        >
          {node}
        </Text>
        {external && (
          <DecorativeGlyph
            name="external-link"
            size={
              (style.fontSize ?? tokens['ki-typography-size-body']) *
              fontScale *
              tokens['ki-link-icon-size'].em
            }
            ink={tokens['ki-link-fg']}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
        )}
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
          {headingText}
        </Text>
      )}
      {children}
    </View>
  );
}
