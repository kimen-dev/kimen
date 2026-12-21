import { DeterminateRing } from './activity.js';
import { arrayData } from '#kimen-shared/array-data';
import { normalizeContext, normalizeSegments } from '#kimen-shared/ki-context-meter-data';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { resolveKiContextMeterProps } from './generated/ki-context-meter.js';
import type { KiContextMeterProps } from './generated/ki-context-meter.js';
import { KiButton } from './ki-button.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiContextMeterProps, KiContextSegment } from './generated/ki-context-meter.js';

const defaults = resolveKiContextMeterProps({ used: 0, max: 0 });
const compactCount = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumFractionDigits: 1,
});
const percentage = new Intl.NumberFormat(undefined, { style: 'percent' });
const series = [
  'ki-context-meter-series-1',
  'ki-context-meter-series-2',
  'ki-context-meter-series-3',
] as const;

export function KiContextMeter(props: KiContextMeterProps): ReactElement {
  const resolved = resolveKiContextMeterProps(props);
  const text = useLocalizer('ki-context-meter');
  const { direction, reducedMotion, tokens, typography } = useComponentTheme('ki-context-meter');
  const buttonTokens = useThemeContext().value.tokens;
  const [open, toggle, setOpen] = useDisclosure(undefined);
  const { capacity, value, share } = normalizeContext(resolved.used, resolved.max);
  const percent = percentage.format(share);
  const summary = text('usageLabel', resolved.usageLabel)
    .replaceAll('{percent}', () => percent)
    .replaceAll('{max}', () => compactCount.format(capacity));
  const segments = normalizeSegments(arrayData(resolved.segments, resolved.segmentsJson), value);
  const other = value - segments.reduce((sum, segment) => sum + segment.value, 0);
  if (other > 0) segments.push({ label: text('otherLabel', resolved.otherLabel), value: other });
  const free = capacity - value;
  const warning =
    capacity > 0 &&
    share >=
      (Number.isFinite(resolved.warnAt)
        ? Math.min(1, Math.max(0, resolved.warnAt))
        : defaults.warnAt);

  const ink = tokens['ki-context-meter-trigger-fg'];
  const track = tokens['ki-context-meter-track-color'];
  const gap = tokens['ki-layout-spacing-xs'];
  return (
    <View testID={resolved.testID} style={{ direction, gap }}>
      <View
        {...passiveAccessibility()}
        accessibilityRole="progressbar"
        accessibilityLabel={text('label', resolved.label)}
        accessibilityValue={{ min: 0, max: capacity || 1, now: value, text: summary }}
        style={{
          position: 'absolute',
          width: tokens['ki-typography-visually-hidden-size'],
          height: tokens['ki-typography-visually-hidden-size'],
        }}
      />
      <DisclosureAction
        label={`${text('label', resolved.label)}: ${percent}${warning ? ` ${text('warningLabel', resolved.warningLabel)}` : ''}`}
        hint={summary}
        expanded={open}
        onExpandedChange={setOpen}
        onActivate={toggle}
        style={{
          alignSelf: 'flex-start',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap,
          paddingInline: tokens['ki-layout-spacing-sm'],
          borderRadius: buttonTokens['ki-button-sm-radius'] ?? tokens['ki-control-radius-item'],
        }}
        paint={(pressed, hovered) => ({
          backgroundColor: pressed
            ? (buttonTokens['ki-button-quaternary-neutral-active-bg'] ??
              tokens['ki-state-layer-pressed'])
            : hovered || open
              ? (buttonTokens['ki-button-quaternary-neutral-hover-bg'] ?? tokens['ki-surface-s1'])
              : undefined,
          transform:
            pressed && !reducedMotion ? [{ scale: tokens['ki-motion-scale-pressed'] }] : undefined,
        })}
      >
        <View
          testID="kimen-context-capacity-ring"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <DeterminateRing
            size={buttonTokens['ki-button-md-icon-size'] ?? tokens['ki-glyph-size-md']}
            stroke={
              buttonTokens['ki-progress-circular-track-width'] ?? tokens['ki-layout-spacing-xs']
            }
            track={track}
            indicator={
              tokens[warning ? 'ki-context-meter-warning-mark' : 'ki-context-meter-mark-color']
            }
            ratio={share}
          />
        </View>
        <Text style={{ ...typography['body-1'], color: ink }}>{percent}</Text>
        {warning && (
          <Text
            style={{
              ...typography['body-1'],
              color: tokens['ki-context-meter-warning-fg'],
              flexShrink: 1,
            }}
          >
            {text('warningLabel', resolved.warningLabel)}
          </Text>
        )}
      </DisclosureAction>
      <DisclosureBody open={open} style={{ gap }}>
        <Text accessibilityRole="header" style={{ ...typography['body-1'], color: ink }}>
          {text('breakdownLabel', resolved.breakdownLabel)}
        </Text>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            flexDirection: 'row',
            backgroundColor: track,
            minHeight: tokens['ki-layout-spacing-xs'],
            borderRadius: gap,
            overflow: 'hidden',
          }}
        >
          {segments.map((segment, index) => (
            <View
              key={index}
              style={{
                backgroundColor: tokens[series[index % series.length] ?? series[0]],
                flexGrow: segment.value,
                flexBasis: tokens['ki-layout-spacing-zero'],
              }}
            />
          ))}
          {free > 0 && (
            <View style={{ flexGrow: free, flexBasis: tokens['ki-layout-spacing-zero'] }} />
          )}
        </View>
        {[...segments, { label: text('freeLabel', resolved.freeLabel), value: free }].map(
          (segment, index) => (
            <View
              key={index}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap,
              }}
            >
              <Text style={{ ...typography['body-1'], color: ink, flexShrink: 1 }}>
                {segment.label}
              </Text>
              <Text style={{ ...typography['body-1'], color: ink }}>
                {compactCount.format(segment.value)}
              </Text>
            </View>
          ),
        )}
        {resolved.compactable && (
          <KiButton size="sm" onClick={() => resolved.onKiCompact?.()}>
            {text('compactLabel', resolved.compactLabel)}
          </KiButton>
        )}
      </DisclosureBody>
    </View>
  );
}
