import { formatExactNumber } from '#kimen-shared/format-exact-number';
import { gaugeTarget, meterBands, meterLevel, thresholdStatus } from '#kimen-shared/ki-meter-math';
import type { ReactElement } from 'react';
import { Platform, Text, View } from 'react-native';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

import '#kimen-glyph/circle-check';
import '#kimen-glyph/circle-x';
import '#kimen-glyph/info';
import '#kimen-glyph/triangle-alert';
import { resolveKiMeterProps } from './generated/ki-meter.js';
import { useLocalizer } from './locale-text.js';
import type { KiMeterProps } from './generated/ki-meter.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme } from './theme-context.js';

export type { KiMeterProps } from './generated/ki-meter.js';

const icons = {
  primary: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-x',
} as const;

const gaugeArc = 'M14 68 A54 54 0 0 1 122 68';
const arcLength = 54 * Math.PI;
const trackUnits = 100;

/** Shows a bounded, read-only measurement as a bar, bullet or gauge. */
export function KiMeter(props: KiMeterProps): ReactElement {
  const {
    label,
    min,
    max,
    value,
    target,
    variant,
    bands,
    tone,
    status,
    thresholds,
    unit,
    targetLabel,
    testID,
  } = resolveKiMeterProps(props);
  const localized = useLocalizer('ki-meter');
  const { tokens, typography, direction, boldText } = useComponentTheme('ki-meter', 'ki-icon');
  const level = meterLevel(min, max, value);
  const gauge = variant === 'gauge';
  const bullet = variant === 'bullet';
  const reference =
    (bullet || gauge) && Number.isFinite(target) && target !== undefined
      ? meterLevel(level.min, level.max, target)
      : undefined;
  const message = status?.trim()
    ? { status: status.trim(), tone }
    : thresholdStatus(level, thresholds ?? []);
  const stateTone = message?.tone;
  const icon = stateTone && Object.hasOwn(icons, stateTone) ? icons[stateTone] : icons.primary;
  const ink =
    stateTone === 'success' || stateTone === 'warning' || stateTone === 'danger'
      ? tokens[`ki-meter-${stateTone}-color`]
      : tokens['ki-meter-indicator-color'];
  const format = formatExactNumber(undefined);
  const reading = (amount: number) =>
    [format(amount), unit].filter(Boolean).join(unit === '%' ? '' : ' ');
  const valueText = reading(level.value);
  const targetText = reference
    ? `${localized('targetLabel', targetLabel)}: ${reading(reference.value)}`
    : undefined;
  const range = { min: level.min, max: level.max, now: level.value };
  // Android reads signed 32-bit integers and stores the range as float32.
  const textRange =
    Platform.OS === 'android' &&
    Object.values(range).some(
      (amount) => (amount | 0) !== amount || Math.fround(amount) !== amount,
    );
  const bounds = textRange ? `${reading(level.min)} – ${reading(level.max)}` : undefined;
  const spoken = [valueText, bounds, message?.status, targetText].filter(Boolean).join(', ');
  const edges = bullet
    ? meterBands(bands, level.min, level.max).map(
        (edge) => meterLevel(level.min, level.max, edge).ratio,
      )
    : [];
  const bandColors = [tokens['ki-surface-s2'], tokens['ki-surface-s3'], tokens['ki-surface-s4']];
  const trackHeight = bullet ? tokens['ki-meter-bullet-size'] : tokens['ki-meter-track-size'];
  const trackColor = tokens['ki-meter-track-color'];
  const lineWidth = tokens['ki-meter-track-size'] * 1.5;
  const edgeWidth = tokens['ki-meter-track-edge-width'];
  const edgeInk = tokens['ki-text-med-em'];
  const hairline = tokens['ki-control-border-width'];
  const targetWidth = tokens['ki-meter-target-width'];
  const gaugeWidth = tokens['ki-meter-gauge-size'] * 3;
  const gaugeHeight = (gaugeWidth * 78) / 136;
  const rtl = direction === 'rtl';
  const trackStart = (start: number, end: number) => (rtl ? 1 - end : start) * trackUnits;
  const bandPath = (start: number, end: number, top: number, bottom: number) =>
    `M${String(trackStart(start, end))} ${String(top)}h${String((end - start) * trackUnits)}V${String(bottom)}H${String(trackStart(start, end))}Z`;
  const zero = tokens['ki-layout-spacing-zero'];
  const gaugeMaxWidth = `${String(trackUnits)}%` as `${number}%`;
  const text = {
    ...typography['body-1'],
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-medium'],
    color: tokens['ki-text-high-em'],
  };
  return (
    <View
      testID={testID}
      accessible={Platform.OS === 'ios'}
      importantForAccessibility="yes"
      role="meter"
      accessibilityLabel={label}
      accessibilityValue={textRange ? { text: spoken } : { text: spoken, ...range }}
      style={{ direction }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ gap: tokens['ki-meter-label-gap'], alignItems: gauge ? 'center' : 'stretch' }}
      >
        {gauge && (
          <View
            style={{
              width: gaugeWidth,
              maxWidth: gaugeMaxWidth,
              minHeight: gaugeHeight,
              justifyContent: 'flex-end',
            }}
          >
            <View
              style={{
                position: 'absolute',
                top: zero,
                start: zero,
                end: zero,
              }}
            >
              <Svg height={gaugeHeight} viewBox="0 0 136 78">
                <G {...(rtl ? { transform: 'translate(136 0) scale(-1 1)' } : {})}>
                  <Path
                    d={gaugeArc}
                    fill="none"
                    stroke={edgeInk}
                    strokeWidth={lineWidth + 2 * edgeWidth}
                    strokeLinecap="round"
                  />
                  <Path
                    d={gaugeArc}
                    fill="none"
                    stroke={trackColor}
                    strokeWidth={lineWidth}
                    strokeLinecap="round"
                  />
                  {level.ratio > 0 && (
                    <Path
                      d={gaugeArc}
                      fill="none"
                      stroke={ink}
                      strokeWidth={lineWidth}
                      strokeDasharray={[arcLength * level.ratio, arcLength]}
                      strokeLinecap="round"
                    />
                  )}
                  {reference && (
                    <>
                      <Line
                        {...gaugeTarget(reference.ratio)}
                        stroke={tokens['ki-surface-s0']}
                        strokeWidth={targetWidth + 2 * hairline}
                      />
                      <Line
                        {...gaugeTarget(reference.ratio)}
                        stroke={tokens['ki-meter-target-color']}
                        strokeWidth={targetWidth}
                      />
                    </>
                  )}
                </G>
              </Svg>
            </View>
            <Text
              style={{
                ...typography['heading-1'],
                color: text.color,
                textAlign: 'center',
                fontVariant: ['tabular-nums'],
                marginTop: gaugeHeight / 2,
              }}
            >
              {valueText}
            </Text>
          </View>
        )}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            columnGap: tokens['ki-meter-reading-gap'],
          }}
        >
          <Text style={text}>{label}</Text>
          {!gauge && <Text style={{ ...text, fontVariant: ['tabular-nums'] }}>{valueText}</Text>}
        </View>
        {!gauge && (
          <View
            style={{
              borderWidth: edgeWidth,
              borderColor: edgeInk,
              borderRadius: bullet
                ? tokens['ki-meter-bullet-radius']
                : Math.min(tokens['ki-meter-track-radius'], trackHeight / 2),
              overflow: 'hidden',
            }}
          >
            <Svg
              height={trackHeight}
              viewBox={`0 0 ${String(trackUnits)} ${String(trackHeight)}`}
              preserveAspectRatio="none"
            >
              <Rect width={trackUnits} height={trackHeight} fill={trackColor} />
              {edges.slice(0, -1).map((edge, index) => (
                <Path
                  key={edge}
                  d={bandPath(edge, edges[index + 1] ?? edge, zero, trackHeight)}
                  fill={bandColors[index] ?? trackColor}
                />
              ))}
              <Path
                d={bandPath(
                  0,
                  level.ratio,
                  bullet ? tokens['ki-meter-marker-inset'] : zero,
                  bullet ? trackHeight - tokens['ki-meter-marker-inset'] : trackHeight,
                )}
                fill={ink}
              />
              {reference && (
                <Line
                  x1={trackStart(reference.ratio, reference.ratio)}
                  x2={trackStart(reference.ratio, reference.ratio)}
                  y1={zero}
                  y2={trackHeight}
                  vectorEffect="non-scaling-stroke"
                  stroke={tokens['ki-meter-target-color']}
                  strokeWidth={targetWidth}
                />
              )}
            </Svg>
          </View>
        )}
        {targetText && <Text style={text}>{targetText}</Text>}
        {message && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: tokens['ki-meter-status-gap'],
            }}
          >
            <KiIcon name={icon} size="sm" />
            <Text style={{ ...text, flexShrink: 1 }}>{message.status}</Text>
          </View>
        )}
      </View>
    </View>
  );
}
