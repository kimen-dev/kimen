import { copySucceeded, feedbackTimeout } from '#kimen-shared/ki-copy-button-behavior';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/check';
import '#kimen-glyph/circle-alert';
import '#kimen-glyph/copy';

import { announceNative } from './activity.js';
import { contentItems, plainText } from './ai-content.js';
import { Control, controlSize, controlVariant } from './control.js';
import { resolveKiCopyButtonProps } from './generated/ki-copy-button.js';
import type { KiCopyButtonProps } from './generated/ki-copy-button.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCopyButtonProps } from './generated/ki-copy-button.js';

const defaults = resolveKiCopyButtonProps({});

export function KiCopyButton(props: KiCopyButtonProps): ReactElement {
  const resolved = resolveKiCopyButtonProps(props);
  const { tokens, typography, theme } = useComponentTheme('ki-button', 'ki-copy-button', 'ki-icon');
  const [feedback, setFeedback] = useState<boolean>();
  const pending = useRef(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const children = contentItems(resolved.children);
  const text = plainText(resolved.children).trim();
  const visible = text !== '' || children.some((child) => typeof child === 'object');
  const label = text || resolved.label.trim() || defaults.label;
  const size = controlSize(resolved.size);
  const iconSize = tokens[`ki-button-${size}-icon-size`];
  const feedbackBackground =
    resolved.variant === 'primary' && feedback !== undefined
      ? tokens[feedback ? 'ki-copy-button-success-bg' : 'ki-copy-button-error-bg']
      : undefined;
  useEffect(
    () => () => {
      generation.current += 1;
      pending.current = false;
      clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    if (pending.current) return;
    pending.current = true;
    const attempt = ++generation.current;
    let value: string | undefined;
    try {
      if (resolved.value !== undefined && resolved.writeClipboard) {
        await resolved.writeClipboard(resolved.value);
        value = resolved.value;
      }
    } catch {
      // A host rejection produces the same feedback as a missing capability.
    }
    if (generation.current !== attempt) return;
    pending.current = false;
    clearTimeout(timer.current);
    const duration = feedbackTimeout(resolved.feedbackDuration);
    const detail = copySucceeded(value) ? { value } : undefined;
    setFeedback(Boolean(detail));
    const message = detail ? resolved.copiedLabel : resolved.copyErrorLabel;
    if (message) announceNative(message);
    if (duration > 0)
      timer.current = setTimeout(() => {
        setFeedback(undefined);
      }, duration);
    if (detail) resolved.onKiCopy?.(detail);
    else resolved.onKiCopyError?.();
  }

  return (
    <Control
      variant={controlVariant(resolved.variant, 'ki-copy-button', theme)}
      tone="neutral"
      size={size}
      role="button"
      label={label}
      state={{}}
      disabled={false}
      loading={false}
      loadingLabel={resolved.label}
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
                name={feedback === undefined ? 'copy' : feedback ? 'check' : 'circle-alert'}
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
  );
}
