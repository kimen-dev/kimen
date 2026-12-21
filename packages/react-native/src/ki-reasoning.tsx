import { formatElapsedTime } from '#kimen-shared/ki-reasoning-duration';
import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';
import '#kimen-glyph/sparkles';

import { announceNative } from './activity.js';
import { renderTextContent } from './ai-content.js';
import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { resolveKiReasoningProps } from './generated/ki-reasoning.js';
import { useLocalizer } from './locale-text.js';
import type { KiReasoningProps } from './generated/ki-reasoning.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme } from './theme-context.js';

export type { KiReasoningProps, KiReasoningToggleDetail } from './generated/ki-reasoning.js';

export function KiReasoning(props: KiReasoningProps): ReactElement {
  const resolved = resolveKiReasoningProps(props);
  const text = useLocalizer('ki-reasoning');
  const { tokens, typography, direction, reducedMotion, theme } = useComponentTheme(
    'ki-reasoning',
    'ki-icon',
  );
  const [open, toggle, setOpen] = useDisclosure(props.open, resolved.open, (next) => {
    resolved.onKiToggle?.({ open: next });
  });
  const done = resolved.status === 'done';
  const label = done
    ? formatElapsedTime(resolved.duration, {
        done: text('doneLabel', resolved.doneLabel),
        singular: text('singularDurationLabel', resolved.singularDurationLabel),
        plural: text('durationLabel', resolved.durationLabel),
      })
    : text('thinkingLabel', resolved.thinkingLabel);
  const previous = useRef(done);
  useEffect(() => {
    if (done !== previous.current && label) announceNative(label);
    previous.current = done;
  }, [done, label]);

  const ink = tokens['ki-reasoning-fg'];
  const highlight = tokens['ki-reasoning-shimmer-fg'];
  const duration = tokens['ki-reasoning-shimmer-duration'];
  const easing = tokens['ki-reasoning-shimmer-easing'];
  const progress = useRef(new Animated.Value(0)).current;
  const animate = !done && !reducedMotion;
  useEffect(() => {
    progress.setValue(0);
    if (!animate) return;
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.bezier(...easing),
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [animate, duration, easing, progress]);
  const shine = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [ink, highlight, ink],
  });
  const summaryFill =
    theme === 'onmars'
      ? (tokens['ki-button-quaternary-neutral-hover-bg'] ?? tokens['ki-surface-s2'])
      : tokens['ki-state-layer-pressed'];
  return (
    <View
      testID={resolved.testID}
      style={{ direction, alignItems: 'flex-start', gap: tokens['ki-reasoning-body-gap'] }}
    >
      <DisclosureAction
        label={label}
        expanded={open}
        onExpandedChange={setOpen}
        onActivate={toggle}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: tokens['ki-reasoning-summary-gap'],
          paddingHorizontal: tokens['ki-layout-spacing-xs'],
          backgroundColor: tokens['ki-reasoning-bg'],
          borderRadius: tokens['ki-control-radius-item'],
        }}
        hoverOverlay={null}
        paint={(pressed, hovered) => ({
          backgroundColor:
            pressed || (hovered && theme === 'onmars') ? summaryFill : tokens['ki-reasoning-bg'],
          transform:
            pressed && !reducedMotion && theme === 'onmars'
              ? [{ scale: tokens['ki-motion-scale-pressed'] }]
              : undefined,
        })}
      >
        <GlyphPresentationContext.Provider value={{ color: ink, size: tokens['ki-icon-size-sm'] }}>
          {done && <KiIcon name="sparkles" size="sm" />}
          {animate ? (
            <Animated.Text style={{ ...typography['body-1'], color: shine, flexShrink: 1 }}>
              {label}
            </Animated.Text>
          ) : (
            <Text style={{ ...typography['body-1'], color: ink, flexShrink: 1 }}>{label}</Text>
          )}
          <KiIcon name={open ? 'chevron-up' : 'chevron-down'} size="sm" />
        </GlyphPresentationContext.Provider>
      </DisclosureAction>
      <DisclosureBody
        open={open}
        style={{
          alignSelf: 'stretch',
          gap: tokens['ki-reasoning-body-gap'],
          borderStartColor: tokens['ki-reasoning-border'],
          borderStartWidth: tokens['ki-reasoning-border-width'],
          paddingStart: tokens['ki-reasoning-body-indent'],
        }}
      >
        {renderTextContent(resolved.children, {
          ...typography['body-1'],
          color: ink,
        })}
      </DisclosureBody>
    </View>
  );
}
