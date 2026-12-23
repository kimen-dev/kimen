import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import '#kimen-glyph/check';
import '#kimen-glyph/circle-alert';
import '#kimen-glyph/copy';

import { buttonText } from './button-text.js';
import { Control, controlSize, controlVariant } from './control.js';
import { useCopyFeedback } from './copy-feedback.js';
import { resolveKiCopyButtonProps } from './generated/ki-copy-button.js';
import type { KiCopyButtonProps } from './generated/ki-copy-button.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { useLocalizer } from './locale-text.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export const copyDefaultLabel = resolveKiCopyButtonProps({}).label;

/** Copy presentation shared by consumers that already know the action name. */
export function CopyControl({
  options: resolved,
  label,
  caption,
}: {
  options: ReturnType<typeof resolveKiCopyButtonProps>;
  label: string;
  caption?: ReactNode;
}): ReactElement {
  const context = useThemeContext();
  const presentation = useComponentTheme('ki-button', 'ki-copy-button', 'ki-icon');
  const { tokens, theme } = presentation;
  const text = useLocalizer('ki-copy-button');
  const { copy, feedback } = useCopyFeedback({
    ...resolved,
    copiedLabel: text('copiedLabel', resolved.copiedLabel),
    copyErrorLabel: text('copyErrorLabel', resolved.copyErrorLabel),
  });
  const visible = caption !== undefined;
  const size = controlSize(resolved.size);
  const iconSize = tokens[`ki-button-${size}-icon-size`];
  const feedbackBackground =
    resolved.variant === 'primary' && feedback !== undefined
      ? tokens[feedback ? 'ki-copy-button-success-bg' : 'ki-copy-button-error-bg']
      : undefined;

  // The shared square layout reads an icon-button size and outline paint. Copy
  // derives both from its required button group without making the icon-button
  // group a dependency.
  const controlTheme = visible
    ? context
    : {
        ...context,
        value: {
          ...context.value,
          tokens: {
            ...tokens,
            [`ki-icon-button-${size}-size`]: tokens[`ki-button-${size}-height`],
            'ki-icon-button-outline-rest-bg': tokens['ki-button-outline-rest-bg'],
            'ki-icon-button-outline-rest-fg': tokens['ki-button-outline-rest-fg'],
            'ki-icon-button-outline-rest-border': tokens['ki-button-outline-rest-border'],
            'ki-icon-button-outline-hover-bg': tokens['ki-button-outline-hover-bg'],
            'ki-icon-button-outline-hover-fg': tokens['ki-button-outline-hover-fg'],
            'ki-icon-button-outline-hover-border': tokens['ki-button-outline-hover-border'],
          },
        },
      };
  return (
    <Theme.Provider value={controlTheme}>
      <Control
        testID={resolved.testID}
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
            {visible && buttonText(presentation, size, ink, caption)}
          </>
        )}
      </Control>
    </Theme.Provider>
  );
}

export function NamedCopyButton(props: KiCopyButtonProps): ReactElement {
  const options = resolveKiCopyButtonProps(props);
  return <CopyControl options={options} label={options.label.trim() || copyDefaultLabel} />;
}
