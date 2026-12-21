import { tokenizeCode } from '#kimen-shared/ki-code-block-behavior';
import '#kimen-glyph/check';
import '#kimen-glyph/circle-alert';
import '#kimen-glyph/copy';

import { Platform, ScrollView, Text, View } from 'react-native';

import { DisclosureAction } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { CodeRuns, codeTextStyle, useCodeScroll } from './code-frame.js';
import { useCopyFeedback } from './copy-feedback.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { KiCodeBlockDefaults as defaults } from './generated/ki-code-block.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { useComponentTheme } from './theme-context.js';

interface MarkdownCodeProps {
  language: string;
  source: string;
  writeClipboard?: KiMarkdownProps['writeClipboard'];
}

interface CopyCodeProps {
  source: string;
  writeClipboard: NonNullable<MarkdownCodeProps['writeClipboard']>;
}

function CopyCode({ source, writeClipboard }: CopyCodeProps) {
  const { tokens } = useComponentTheme('ki-button', 'ki-copy-button');
  const { copy, feedback } = useCopyFeedback({
    value: source,
    writeClipboard,
    copiedLabel: defaults.copiedLabel,
    copyErrorLabel: defaults.copyErrorLabel,
  });
  const ink =
    feedback === undefined
      ? tokens['ki-button-quaternary-neutral-rest-fg']
      : tokens[feedback ? 'ki-copy-button-success-fg' : 'ki-copy-button-error-fg'];

  return (
    <DisclosureAction
      label={defaults.copyLabel}
      onActivate={() => void copy()}
      style={{ borderRadius: tokens['ki-button-xs-radius'] }}
      paint={(pressed) => ({
        backgroundColor: pressed ? tokens['ki-button-quaternary-neutral-active-bg'] : undefined,
      })}
    >
      <DecorativeGlyph
        name={feedback === undefined ? 'copy' : feedback ? 'check' : 'circle-alert'}
        size={tokens['ki-button-xs-icon-size']}
        ink={ink}
        strokeWidth={tokens['ki-glyph-stroke-width']}
      />
    </DisclosureAction>
  );
}

/** Fenced samples share the public code surface and copy feedback. */
export function MarkdownCode({ source, language, writeClipboard }: MarkdownCodeProps) {
  const { direction, tokens, typography } = useComponentTheme('ki-code-block');
  const scroll = useCodeScroll(tokens);
  const label = language.trim() || defaults.label;
  const padding = tokens['ki-code-padding'];
  const lineStyle = { ...codeTextStyle(tokens), paddingHorizontal: padding };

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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: tokens['ki-layout-spacing-xs'],
          padding: tokens['ki-code-header-padding'],
          borderBottomWidth: tokens['ki-code-border-width'],
          borderBottomColor: tokens['ki-code-border'],
        }}
      >
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ ...typography['caption-1'], color: tokens['ki-code-header-fg'], flexShrink: 1 }}
        >
          {label}
        </Text>
        {writeClipboard && <CopyCode source={source} writeClipboard={writeClipboard} />}
      </View>
      <ScrollView {...scroll} horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <View
          {...passiveAccessibility()}
          accessibilityRole="text"
          accessibilityLabel={label}
          accessibilityValue={{ text: source }}
          style={{ paddingVertical: padding, flexGrow: 1 }}
        >
          {tokenizeCode(source, language).map((runs, index) => (
            <Text key={index} selectable={Platform.OS === 'ios'} style={lineStyle}>
              <CodeRuns runs={runs} tokens={tokens} />
            </Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
