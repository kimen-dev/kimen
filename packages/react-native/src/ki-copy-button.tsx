import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/check';
import '#kimen-glyph/circle-alert';
import '#kimen-glyph/copy';

import { contentItems, plainText } from './ai-content.js';
import { Control, controlSize, controlVariant } from './control.js';
import { useCopyFeedback } from './copy-feedback.js';
import { resolveKiCopyButtonProps } from './generated/ki-copy-button.js';
import type { KiCopyButtonProps } from './generated/ki-copy-button.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiCopyButtonProps } from './generated/ki-copy-button.js';

const defaults = resolveKiCopyButtonProps({});

export function KiCopyButton(props: KiCopyButtonProps): ReactElement {
  const resolved = resolveKiCopyButtonProps(props);
  const context = useThemeContext();
  const { tokens, typography, theme } = useComponentTheme('ki-button', 'ki-copy-button', 'ki-icon');
  const { copy, feedback } = useCopyFeedback(resolved);
  const children = contentItems(resolved.children);
  const text = plainText(resolved.children).trim();
  const visible = text !== '' || children.some((child) => typeof child === 'object');
  const label =
    text ||
    (visible && !Object.hasOwn(props, 'label')
      ? undefined
      : resolved.label.trim() || defaults.label);
  const size = controlSize(resolved.size);
  const iconSize = tokens[`ki-button-${size}-icon-size`];
  const feedbackBackground =
    resolved.variant === 'primary' && feedback !== undefined
      ? tokens[feedback ? 'ki-copy-button-success-bg' : 'ki-copy-button-error-bg']
      : undefined;

  // The shared square layout reads an icon-button size. Copy derives it from its
  // required button group without making the icon-button group a dependency.
  const controlTheme = visible
    ? context
    : {
        ...context,
        value: {
          ...context.value,
          tokens: {
            ...tokens,
            [`ki-icon-button-${size}-size`]: tokens[`ki-button-${size}-height`],
          },
        },
      };
  return (
    <Theme.Provider value={controlTheme}>
      <Control
        variant={controlVariant(resolved.variant, 'ki-copy-button', theme)}
        tone="neutral"
        size={size}
        role="button"
        label={label}
        state={{}}
        disabled={false}
        loading={false}
        toggle={false}
        selected={false}
        iconOnly={!visible}
        onActivate={() => void copy()}
      >
        {(ink) => (
          <>
            <GlyphPresentationContext.Provider
              value={{
                size: iconSize,
                color:
                  feedback === undefined
                    ? ink
                    : feedback
                      ? tokens['ki-copy-button-success-fg']
                      : tokens['ki-copy-button-error-fg'],
              }}
            >
              <View
                style={{
                  minWidth: iconSize,
                  minHeight: iconSize,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderRadius: tokens[`ki-button-${size}-radius`],
                  backgroundColor: feedbackBackground,
                }}
              >
                <KiIcon
                  name={
                    feedback === undefined
                      ? (resolved.iconName ?? 'copy')
                      : feedback
                        ? 'check'
                        : 'circle-alert'
                  }
                />
              </View>
            </GlyphPresentationContext.Provider>
            {visible && (
              <Text
                style={{
                  ...typography['body-1'],
                  color: ink,
                  fontSize: tokens[`ki-button-${size}-font-size`],
                  flexShrink: 1,
                }}
              >
                {resolved.children}
              </Text>
            )}
          </>
        )}
      </Control>
    </Theme.Provider>
  );
}
