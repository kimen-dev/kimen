import '#kimen-glyph/rotate-ccw';
import { restoreTarget } from '#kimen-shared/ki-checkpoint-behavior';
import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import '#kimen-glyph/history';

import { useAnnouncement } from './activity.js';
import { renderTextContent } from './ai-content.js';
import { resolveKiCheckpointProps } from './generated/ki-checkpoint.js';
import type { KiCheckpointProps } from './generated/ki-checkpoint.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiButton } from './ki-button.js';
import { KiIcon } from './ki-icon.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCheckpointProps } from './generated/ki-checkpoint.js';

export function KiCheckpoint(props: KiCheckpointProps): ReactElement {
  const resolved = resolveKiCheckpointProps(props);
  const localized = useLocalizer('ki-checkpoint');
  const { typography, direction, tokens } = useComponentTheme('ki-checkpoint', 'ki-icon');
  const [decision, setDecision] = useState<string>();
  const armed = useRef<string | undefined>(undefined);
  const target = restoreTarget(resolved.restorable, resolved.checkpointId ?? '') || undefined;
  const confirming = target !== undefined && decision === target;
  if (decision !== undefined && target !== decision) setDecision(undefined);

  function close() {
    armed.current = undefined;
    setDecision(undefined);
  }

  function restore() {
    if (!confirming || armed.current !== target) return;
    close();
    resolved.onKiRestore?.({ id: target });
  }

  useAnnouncement(resolved.resultLabel);
  const color = tokens['ki-checkpoint-fg'];
  const gap = tokens['ki-layout-spacing-xs'];
  const width = tokens['ki-outline-hairline-width'];
  const rule = (
    <View
      testID="kimen-checkpoint-rule"
      pointerEvents="none"
      style={{ flexGrow: 1, minWidth: gap }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height={width}>
        <Line
          x1="0%"
          x2="100%"
          y1={width / 2}
          y2={width / 2}
          stroke={tokens['ki-checkpoint-line-color']}
          strokeWidth={width}
          strokeDasharray={[gap, tokens['ki-layout-spacing-xxs']]}
        />
      </Svg>
    </View>
  );

  return (
    <View testID={resolved.testID} style={{ direction, gap }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
        {rule}
        <GlyphPresentationContext.Provider value={{ color, size: tokens['ki-icon-size-sm'] }}>
          <KiIcon name="history" size="sm" />
        </GlyphPresentationContext.Provider>
        <Text
          accessibilityRole="text"
          accessibilityLabel={resolved.label}
          style={{
            ...typography['caption-1'],
            color,
            flexShrink: 1,
            fontWeight: tokens['ki-typography-weight-body-semibold'],
          }}
        >
          {resolved.label}
        </Text>
        {resolved.time && (
          <Text
            style={{
              ...typography['caption-1'],
              color,
              fontWeight: tokens['ki-typography-weight-body-semibold'],
            }}
          >
            {resolved.time}
          </Text>
        )}
        {target && (
          <KiButton
            size="xs"
            variant="quaternary"
            start={<KiIcon name="rotate-ccw" />}
            onClick={() => {
              armed.current = target;
              setDecision(target);
            }}
          >
            {localized('restoreLabel', resolved.restoreLabel)}
          </KiButton>
        )}
        {rule}
      </View>
      {confirming && (
        <View
          style={{
            gap,
            padding: tokens['ki-layout-spacing-sm'],
            backgroundColor: tokens['ki-surface-s1'],
            borderRadius: tokens['ki-button-sm-radius'],
          }}
        >
          <Text accessibilityRole="header" style={{ ...typography['body-1'], color }}>
            {localized('confirmationLabel', resolved.confirmationLabel)}
          </Text>
          {resolved.consequence && (
            <Text style={{ ...typography['body-1'], color }}>{resolved.consequence}</Text>
          )}
          {renderTextContent(resolved.details, { ...typography['body-1'], color })}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            <KiButton size="sm" variant="secondary" onClick={close}>
              {localized('cancelLabel', resolved.cancelLabel)}
            </KiButton>
            <KiButton size="sm" variant="primary" tone="danger" onClick={restore}>
              {localized('restoreLabel', resolved.restoreLabel)}
            </KiButton>
          </View>
        </View>
      )}
    </View>
  );
}
