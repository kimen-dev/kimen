import '#kimen-glyph/sparkles';

import { provenanceText } from '#kimen-shared/ki-ai-label-provenance';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiAiLabelProps } from './generated/ki-ai-label.js';
import type { KiAiLabelProps } from './generated/ki-ai-label.js';
import { useLocalizer } from './locale-text.js';
import { DisclosurePopover } from './popover-view.js';
import { OverlayAction } from './overlay-content.js';
import { usePointerHover } from './pointer-hover.js';
import { useComponentTheme } from './theme-context.js';

export type { KiAiLabelProps } from './generated/ki-ai-label.js';

const { triggerLabel: fallbackLabel } = resolveKiAiLabelProps({});

export function KiAiLabel(props: KiAiLabelProps) {
  const resolved = resolveKiAiLabelProps(props);
  const { direction, reducedMotion, tokens, typography } = useComponentTheme(
    'ki-ai-label',
    'ki-popover',
  );
  const localized = useLocalizer('ki-ai-label');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const explanation = provenanceText(resolved.explanation);
  const stockDisclosure = !resolved.provided.label && !resolved.provided.triggerLabel;
  const name =
    resolved.provided.triggerLabel && resolved.triggerLabel.trim()
      ? localized('triggerLabel', resolved.triggerLabel)
      : stockDisclosure || !resolved.label.trim()
        ? localized('triggerLabel', fallbackLabel)
        : undefined;
  const model = provenanceText(resolved.model);
  const generatedAt = provenanceText(resolved.generatedAt);
  const medium = resolved.size === 'md';
  const markHeight = tokens[medium ? 'ki-ai-label-md-height' : 'ki-ai-label-sm-height'];
  const target = Math.max(tokens['ki-control-size-touch'], markHeight);
  const ink = tokens['ki-ai-label-fg'];
  const radius = tokens['ki-ai-label-radius'];
  const borderWidth = tokens['ki-ai-label-border-width'];
  const gap = tokens['ki-ai-label-gap'];
  const text = {
    ...typography['caption-2'],
    color: ink,
    fontWeight: tokens['ki-typography-weight-body-semibold'],
  };
  const transform = tokens['ki-ai-label-active-transform'];
  const detail = { ...typography['body-1'], color: tokens['ki-popover-fg'] };

  // The visible mark carries the identifier whether or not it opens an explanation.
  function mark(pressed = false, hover = false) {
    return (
      <View
        testID={resolved.testID}
        style={{
          direction,
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: markHeight,
          gap,
          paddingHorizontal:
            tokens[medium ? 'ki-ai-label-md-padding-inline' : 'ki-ai-label-sm-padding-inline'],
          borderRadius: radius,
          backgroundColor: tokens['ki-ai-label-bg'],
          overflow: 'hidden',
          transform: pressed && !reducedMotion ? [...transform] : undefined,
        }}
      >
        {(pressed || hover) && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              position: 'absolute',
              inset: tokens['ki-layout-spacing-zero'],
              backgroundColor:
                tokens[pressed ? 'ki-ai-label-active-overlay' : 'ki-ai-label-hover-overlay'],
              borderRadius: radius,
              borderWidth: pressed ? borderWidth : undefined,
              borderColor: ink,
            }}
          />
        )}
        <DecorativeGlyph
          name="sparkles"
          size={tokens[medium ? 'ki-ai-label-md-icon-size' : 'ki-ai-label-sm-icon-size']}
          ink={ink}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
        <Text style={{ ...text, flexShrink: 1 }}>{localized('label', resolved.label)}</Text>
      </View>
    );
  }

  if (!explanation) {
    if (open) setOpen(false);
    if (focused) setFocused(false);
    if (pressed) setPressed(false);
    return mark();
  }

  return (
    <DisclosurePopover
      open={open}
      closeLabel={localized('closeLabel', resolved.closeLabel)}
      label={localized('popoverLabel', resolved.popoverLabel)}
      onKiOpen={() => {
        setOpen(true);
      }}
      onClosed={() => {
        setOpen(false);
      }}
      for={
        <Pressable
          {...pointer}
          accessibilityRole="button"
          accessibilityLabel={name}
          focusable
          onAccessibilityTap={Platform.OS === 'ios' ? () => undefined : undefined}
          onPressIn={() => {
            setPressed(true);
          }}
          onPressOut={() => {
            setPressed(false);
          }}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          style={{
            alignSelf: 'flex-start',
            justifyContent: 'center',
            direction,
            minWidth: target,
            minHeight: target,
            borderRadius: radius,
            outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
            outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
            outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
          }}
        >
          {mark(pressed, hovered)}
        </Pressable>
      }
    >
      <View style={{ gap: tokens['ki-ai-label-popover-gap'] }}>
        <Text style={detail}>{explanation}</Text>
        {model ? (
          <Text style={detail}>
            {localized('modelLabel', resolved.modelLabel)} {model}
          </Text>
        ) : null}
        {generatedAt ? (
          <Text style={detail}>
            {localized('generatedAtLabel', resolved.generatedAtLabel)} {generatedAt}
          </Text>
        ) : null}
        {resolved.revertible && (
          <OverlayAction
            label={localized('revertLabel', resolved.revertLabel)}
            color={detail.color}
            onPress={() => {
              setOpen(false);
              resolved.onKiRevert?.();
            }}
          />
        )}
      </View>
    </DisclosurePopover>
  );
}
