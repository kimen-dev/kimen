import { arrayData } from '#kimen-shared/array-data';
import { normalizeContext, normalizeSegments } from '#kimen-shared/ki-context-meter-data';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { resolveKiContextMeterProps } from './generated/ki-context-meter.js';
import type { KiContextMeterProps } from './generated/ki-context-meter.js';
import { KiButton } from './ki-button.js';
import { useComponentTheme } from './theme-context.js';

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
  const { direction, tokens, typography } = useComponentTheme('ki-context-meter');
  const [open, toggle, setOpen] = useDisclosure(undefined);
  const { capacity, value, share } = normalizeContext(resolved.used, resolved.max);
  const percent = percentage.format(share);
  const summary = resolved.usageLabel
    .replaceAll('{percent}', () => percent)
    .replaceAll('{max}', () => compactCount.format(capacity));
  const segments = normalizeSegments(arrayData(resolved.segments, resolved.segmentsJson), value);
  const other = value - segments.reduce((sum, segment) => sum + segment.value, 0);
  if (other > 0) segments.push({ label: resolved.otherLabel, value: other });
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
        accessibilityLabel={resolved.label}
        accessibilityValue={{ min: 0, max: capacity || 1, now: value, text: summary }}
        style={{
          flexDirection: 'row',
          backgroundColor: track,
          minHeight: tokens['ki-layout-spacing-xxs'],
          borderRadius: gap,
          overflow: 'hidden',
        }}
      >
        {value > 0 && (
          <View
            style={{
              flexGrow: value,
              flexBasis: tokens['ki-layout-spacing-zero'],
              backgroundColor: warning
                ? tokens['ki-context-meter-warning-mark']
                : tokens['ki-context-meter-mark-color'],
            }}
          />
        )}
        {free > 0 && (
          <View style={{ flexGrow: free, flexBasis: tokens['ki-layout-spacing-zero'] }} />
        )}
      </View>
      <DisclosureAction
        label={`${resolved.label}: ${percent}${warning ? ` ${resolved.warningLabel}` : ''}`}
        hint={summary}
        expanded={open}
        onExpandedChange={setOpen}
        onActivate={toggle}
        style={{ alignSelf: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap }}
      >
        <Text style={{ ...typography['body-1'], color: ink }}>{percent}</Text>
        {warning && (
          <Text
            style={{
              ...typography['body-1'],
              color: tokens['ki-context-meter-warning-fg'],
              flexShrink: 1,
            }}
          >
            {resolved.warningLabel}
          </Text>
        )}
      </DisclosureAction>
      <DisclosureBody open={open} style={{ gap }}>
        <Text accessibilityRole="header" style={{ ...typography['body-1'], color: ink }}>
          {resolved.breakdownLabel}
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
        {[...segments, { label: resolved.freeLabel, value: free }].map((segment, index) => (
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
        ))}
        {resolved.compactable && (
          <KiButton size="sm" onClick={() => resolved.onKiCompact?.()}>
            {resolved.compactLabel}
          </KiButton>
        )}
      </DisclosureBody>
    </View>
  );
}
