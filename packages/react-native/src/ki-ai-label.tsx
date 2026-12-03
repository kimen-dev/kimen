import '#kimen-glyph/sparkles';

import { provenanceText } from '#kimen-shared/ki-ai-label-provenance';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiAiLabelProps } from './generated/ki-ai-label.js';
import type { KiAiLabelProps } from './generated/ki-ai-label.js';
import { DisclosurePopover } from './popover-disclosure.js';
import { OverlayAction } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiAiLabelProps } from './generated/ki-ai-label.js';

const { triggerLabel: fallbackLabel } = resolveKiAiLabelProps({});

export function KiAiLabel(props: KiAiLabelProps) {
  const resolved = resolveKiAiLabelProps(props);
  const { direction, reducedMotion, tokens, typography } = useComponentTheme(
    'ki-ai-label',
    'ki-popover',
  );
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const explanation = provenanceText(resolved.explanation);
  const stockDisclosure = !resolved.provided.label && !resolved.provided.triggerLabel;
  const name =
    resolved.provided.triggerLabel && resolved.triggerLabel.trim()
      ? resolved.triggerLabel
      : stockDisclosure || !resolved.label.trim()
        ? fallbackLabel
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
  const text = { ...typography['body-1'], color: ink };
  const transform = tokens['ki-ai-label-active-transform'];
  const detail = { ...typography['body-1'], color: tokens['ki-popover-fg'] };

  function mark(pressed = false) {
    return (
      <View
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
        {pressed && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              position: 'absolute',
              inset: tokens['ki-layout-spacing-zero'],
              backgroundColor: tokens['ki-ai-label-active-overlay'],
              borderRadius: radius,
              borderWidth,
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
        <Text style={{ ...text, flexShrink: 1 }}>{resolved.label}</Text>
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
      closeLabel={resolved.closeLabel}
      label={resolved.popoverLabel}
      onKiOpen={() => {
        setOpen(true);
      }}
      onClosed={() => {
        setOpen(false);
      }}
      for={
        <Pressable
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
          {mark(pressed)}
        </Pressable>
      }
    >
      <View style={{ gap: tokens['ki-ai-label-popover-gap'] }}>
        <Text style={detail}>{explanation}</Text>
        {model ? (
          <Text style={detail}>
            {resolved.modelLabel} {model}
          </Text>
        ) : null}
        {generatedAt ? (
          <Text style={detail}>
            {resolved.generatedAtLabel} {generatedAt}
          </Text>
        ) : null}
        {resolved.revertible && (
          <OverlayAction
            label={resolved.revertLabel}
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
