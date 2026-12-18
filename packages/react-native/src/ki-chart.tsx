import { rankedRows } from '#kimen-shared/chart-bar-list';
import { chartColor } from '#kimen-shared/chart-data';
import { donutParts } from '#kimen-shared/chart-donut';
import { channelFormatter } from '#kimen-shared/chart-format';
import { gridLegend } from '#kimen-shared/chart-grid';
import { hitTest, type PlotTarget } from '#kimen-shared/chart-layout';
import { prepareChart } from '#kimen-shared/chart-model';
import { drawPlot, plotContext, plotHeight } from '#kimen-shared/chart-plot';
import { chartReading } from '#kimen-shared/chart-reading';
import { chartSelection } from '#kimen-shared/chart-selection';
import { useInsertionEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { chartCellInk, chartInk, paintChartSvg } from './chart-svg-native.js';
import { resolveKiChartProps } from './generated/ki-chart.js';
import type { KiChartProps } from './generated/ki-chart.js';
import { useLocalizer } from './locale-text.js';
import { navigateNative } from './navigation.js';
import { DataAction } from './data-action.js';
import { isDirectHoverPointer, isHoverPointer } from './pointer-hover.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type {
  ChartAggregate,
  ChartDateFormat,
  ChartDatum,
  ChartField,
  ChartLine,
  ChartMarker,
  ChartNumberFormat,
  ChartNumberFormatOptions,
  ChartSankeyLink,
  ChartSankeyNode,
  ChartStatus,
  ChartStatuses,
  ChartUnit,
  ChartValue,
  KiChartProps,
  SimpleUnit,
} from './generated/ki-chart.js';

/** Draws a native chart and exposes its readings as individually traversable text and actions. */
export function KiChart(props: KiChartProps): ReactElement {
  const resolved = resolveKiChartProps(props);
  const localized = useLocalizer('ki-chart');
  const options = {
    ...resolved,
    chartRoleLabel: localized('chartRoleLabel', resolved.chartRoleLabel),
    conversionLabel: localized('conversionLabel', resolved.conversionLabel),
    countLabel: localized('countLabel', resolved.countLabel),
    denseLabel: localized('denseLabel', resolved.denseLabel),
    dropOffLabel: localized('dropOffLabel', resolved.dropOffLabel),
    emptyLabel: localized('emptyLabel', resolved.emptyLabel),
    hideDataLabel: localized('hideDataLabel', resolved.hideDataLabel),
    legendLabel: localized('legendLabel', resolved.legendLabel),
    missingValueLabel: localized('missingValueLabel', resolved.missingValueLabel),
    noDataLabel: localized('noDataLabel', resolved.noDataLabel),
    otherLabel: localized('otherLabel', resolved.otherLabel),
    rangeLabel: localized('rangeLabel', resolved.rangeLabel),
    referenceLabel: localized('referenceLabel', resolved.referenceLabel),
    shareLabel: localized('shareLabel', resolved.shareLabel),
    sourceLabel: localized('sourceLabel', resolved.sourceLabel),
    targetLabel: localized('targetLabel', resolved.targetLabel),
    totalLabel: localized('totalLabel', resolved.totalLabel),
    valueLabel: localized('valueLabel', resolved.valueLabel),
    viewDataLabel: localized('viewDataLabel', resolved.viewDataLabel),
  };
  const { tokens, typography, direction, theme } = useComponentTheme('ki-chart');
  const { route } = useThemeContext();
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number>();
  const [open, setOpen] = useState(false);
  const {
    type,
    data,
    resolveSource,
    x,
    y,
    color,
    hrefField,
    allowedUrlOrigins,
    summary,
    statuses,
    line,
    domain,
    markers,
    axes,
    bins,
    binWidth,
    max,
    nodes,
    links,
    otherLabel,
    lang,
  } = options;
  type Palette = Parameters<typeof prepareChart>[2];
  const committed = useRef<{ type: typeof type; color: typeof color; palette: Palette }>(undefined);
  const { model, palette } = useMemo(() => {
    const current = committed.current;
    const palette = new Map(
      current?.type === type && current.color === color ? current.palette : undefined,
    );
    const rows = data?.rows ?? (data?.source ? resolveSource?.(data.source) : undefined);
    const model = prepareChart(
      Array.isArray(rows) ? rows : [],
      {
        type,
        x,
        y,
        color,
        hrefField,
        allowedUrlOrigins,
        summary,
        statuses,
        line,
        domain,
        markers,
        axes,
        bins,
        binWidth,
        max,
        nodes,
        links,
      },
      palette,
      otherLabel,
    );
    return { model, palette };
  }, [
    type,
    data,
    resolveSource,
    x,
    y,
    color,
    hrefField,
    allowedUrlOrigins,
    summary,
    statuses,
    line,
    domain,
    markers,
    axes,
    bins,
    binWidth,
    max,
    nodes,
    links,
    otherLabel,
  ]);
  useInsertionEffect(() => {
    committed.current = { type, color, palette };
  }, [type, color, palette]);
  const [selection, setSelection] = useState<{
    model: typeof model;
    index: number;
    detail: ReturnType<typeof chartSelection>;
  }>();
  const delivered = useRef(selection);
  useLayoutEffect(() => {
    if (selection === delivered.current) return;
    delivered.current = selection;
    if (selection?.detail) options.onKiSelect?.(selection.detail);
  }, [selection, options.onKiSelect]);

  const [preview, setPreview] = useState<{ model: typeof model; index: number }>();
  const hovered = preview?.model === model ? (preview?.index ?? -1) : -1;
  const active = selection?.model === model ? (selection?.index ?? -1) : -1;
  const preparedX = model?.x;
  const preparedY = model?.y;
  const donut =
    type === 'donut' && model && preparedX && preparedY
      ? donutParts(model.bands, otherLabel, preparedX, preparedY)
      : undefined;
  const minimum = tokens['ki-control-size-touch'];
  const width = Math.max(minimum, measured ?? window.width - 2 * tokens['ki-chart-padding']);
  const height = plotHeight(type, model, minimum, options.compact);
  const ranked = type === 'bar-list' && model ? rankedRows(model) : undefined;
  const grid = model?.grid;
  const hasData = Boolean(grid?.cells.length ?? model?.sankey ?? model?.bands.length);
  const hasMarks = grid
    ? hasData && !grid.tooDense
    : donut
      ? donut.parts.length > 0
      : Boolean(model?.sankey) ||
        Boolean(model?.overlay?.size) ||
        model?.bands.some((band) => band.values.length) === true;
  const context =
    model && preparedX && preparedY
      ? plotContext(model, width, height, direction === 'rtl', preparedX, preparedY, lang)
      : undefined;
  const plot =
    context && preparedX && preparedY && hasMarks && !ranked
      ? drawPlot(
          context,
          options,
          preparedX,
          preparedY,
          hovered < 0 ? active : hovered,
          donut,
          model,
          minimum,
        )
      : undefined;
  const targets: PlotTarget[] =
    ranked?.map(({ category, values }) => ({
      title: context?.xText(category) ?? String(category),
      values,
      point: [0, 0],
    })) ??
    plot?.targets ??
    [];
  const reading = chartReading(options, model, donut, open, lang);
  const matrixLegend =
    grid && !grid.tooDense
      ? gridLegend(
          grid,
          type === 'tracker',
          options.noDataLabel,
          color && 'type' in color ? channelFormatter(color, lang) : String,
          options.lowLabel,
          options.highLabel,
        )
      : undefined;
  const legend =
    matrixLegend ??
    reading.legend.map(({ label, value, slot }) => ({
      label: [label, value].filter(Boolean).join(' · '),
      color: chartColor(slot),
      mark: undefined,
    }));

  const text = { ...typography['body-1'], color: tokens['ki-chart-fg'] };
  const actionText = { ...text, flexShrink: 1 };
  const plotWidth = plot?.width ?? width;
  const plotBlockSize = plot?.height ?? height;
  // Scale the shared layout as a unit so gutters, tick spacing and marks
  // retain their proportions as labels grow. The native frame can scroll it.
  const fontScale = Math.max(1, window.fontScale);
  const displayWidth = plotWidth * fontScale;
  const activeTarget = targets[active];
  const previewTarget = hovered !== active ? targets[hovered] : undefined;
  const targetAt = (x: number, y: number) =>
    hitTest(targets, x / fontScale, y / fontScale, type === 'line' || type === 'area');
  function inspect(index: number, datum = targets[index]?.values[0]) {
    if (!targets[index]) return;
    setSelection({ model, index, detail: chartSelection(datum) });
  }
  function targetLabel(target: PlotTarget): string {
    return [
      target.title,
      ...reading
        .details(target)
        .map(({ label, text }, index) =>
          [
            (label === '' ? undefined : label) ??
              (index === 0 && target.values.length && !target.summary && target.text === undefined
                ? (preparedY?.title ?? preparedY?.field)
                : undefined),
            text,
          ]
            .filter(Boolean)
            .join(' '),
        ),
    ]
      .filter(Boolean)
      .join(', ');
  }

  return (
    <View
      testID={options.testID}
      style={{
        direction,
        minWidth: tokens['ki-layout-spacing-zero'],
        backgroundColor: tokens['ki-chart-bg'],
        padding: tokens['ki-chart-padding'],
        borderRadius: tokens['ki-chart-radius'],
        gap: tokens['ki-chart-gap'],
      }}
    >
      <Text
        accessibilityRole="header"
        accessibilityHint={options.chartRoleLabel}
        style={{
          ...typography['title-1'],
          color: tokens['ki-chart-fg'],
        }}
      >
        {options.heading}
      </Text>
      <Text style={text}>{options.description}</Text>
      {legend.length > 0 && (
        <View
          role="list"
          accessibilityLabel={options.legendLabel}
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: tokens['ki-chart-gap'],
          }}
        >
          {legend.map(({ label, color, mark }, index) => {
            const fill = chartInk(color, tokens) as string;
            return (
              <View
                key={index}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: tokens['ki-chart-label-gap'],
                }}
              >
                <View
                  style={{
                    minWidth: tokens['ki-chart-swatch-size'],
                    minHeight: tokens['ki-chart-swatch-size'],
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: fill,
                    borderRadius: tokens['ki-chart-swatch-radius'],
                    borderColor: tokens['ki-outline-strong'],
                    borderWidth: tokens['ki-chart-border-width'],
                  }}
                >
                  {mark && (
                    <Text
                      style={{
                        ...typography['caption-1'],
                        color: chartCellInk(fill, tokens),
                        paddingHorizontal: tokens['ki-chart-label-gap'],
                      }}
                    >
                      {mark}
                    </Text>
                  )}
                </View>
                {!!label && <Text style={text}>{label}</Text>}
              </View>
            );
          })}
        </View>
      )}
      <View
        onLayout={(event) => {
          const { width } = event.nativeEvent.layout;
          if (width > 0) setMeasured(width);
        }}
      >
        {ranked?.length ? (
          ranked.map(({ href, category, start, size }, index) => {
            const target = targets[index];
            if (!target) return null;
            return (
              <DataAction
                key={String(category)}
                role={href ? 'link' : 'button'}
                onActivate={() => {
                  if (href) navigateNative(href, route);
                  else inspect(index);
                }}
              >
                {size > 0 && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: tokens['ki-layout-spacing-zero'],
                      bottom: tokens['ki-layout-spacing-zero'],
                      start: `${String(start)}%`,
                      width: `${String(size)}%`,
                      borderWidth: tokens['ki-chart-border-width'],
                      borderColor: tokens['ki-outline-strong'],
                      borderRadius:
                        tokens[
                          options.compact ? 'ki-chart-ranked-fill-radius' : 'ki-chart-ranked-radius'
                        ],
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        backgroundColor:
                          tokens[
                            String(category) === options.highlight ||
                            (!options.compact &&
                              theme !== 'material3' &&
                              options.highlight === undefined)
                              ? 'ki-chart-1'
                              : 'ki-chart-neutral'
                          ],
                        opacity: tokens['ki-chart-area-opacity'],
                      }}
                    />
                  </View>
                )}
                <Text style={actionText}>{targetLabel(target)}</Text>
              </DataAction>
            );
          })
        ) : plot ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ScrollView horizontal scrollEnabled={displayWidth > width} directionalLockEnabled>
              <Svg
                width={displayWidth}
                height={plotBlockSize * fontScale}
                viewBox={`0 0 ${String(plotWidth)} ${String(plotBlockSize)}`}
                onPointerMove={(event) => {
                  if (!isHoverPointer(event)) return;
                  const { nativeEvent } = event;
                  const index = targetAt(nativeEvent.offsetX, nativeEvent.offsetY);
                  if (index !== hovered) setPreview(index < 0 ? undefined : { model, index });
                }}
                onPointerLeaveCapture={(event) => {
                  if (isDirectHoverPointer(event)) setPreview(undefined);
                }}
              >
                <Rect
                  width={plotWidth}
                  height={plotBlockSize}
                  fill={tokens['ki-surface-transparent']}
                  onPress={(event) => {
                    const { locationX, locationY } = event.nativeEvent;
                    inspect(targetAt(locationX, locationY));
                  }}
                />
                {[plot.grid, plot.marks, plot.crosshair].map((layer, index) =>
                  paintChartSvg(
                    layer,
                    {
                      tokens,
                      typography,
                      activate: inspect,
                      direction,
                      fontScale,
                      showHorizontalGrid: theme === 'material3',
                    },
                    index,
                  ),
                )}
              </Svg>
            </ScrollView>
          </View>
        ) : (
          <Text style={text}>{grid?.tooDense ? options.denseLabel : options.emptyLabel}</Text>
        )}
      </View>
      {previewTarget && (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={text}
        >
          {targetLabel(previewTarget)}
        </Text>
      )}
      {activeTarget && (
        <Text accessibilityLiveRegion="polite" style={text}>
          {targetLabel(activeTarget)}
        </Text>
      )}
      {hasData && (
        <DataAction
          state={{ expanded: open }}
          style={options.compact ? { alignSelf: 'flex-end' } : undefined}
          onActivate={() => {
            setOpen(!open);
          }}
        >
          <Text style={actionText}>{open ? options.hideDataLabel : options.viewDataLabel}</Text>
        </DataAction>
      )}
      {open && hasData && (
        <View role="list" accessibilityLabel={options.heading}>
          {targets.map((target, index) => {
            const href = ranked?.[index]?.href;
            const values = target.values.filter((datum) => datum.category !== null);
            if (!values.length) {
              return (
                <Text key={index} style={text}>
                  {targetLabel(target)}
                </Text>
              );
            }
            return values.map((datum, position) => (
              <DataAction
                key={`${String(index)}:${String(position)}`}
                role={href ? 'link' : 'button'}
                onActivate={() => {
                  if (href) navigateNative(href, route);
                  else inspect(index, datum);
                }}
              >
                <Text style={actionText}>{targetLabel({ ...target, values: [datum] })}</Text>
              </DataAction>
            ));
          })}
          {reading.tableRows?.map((row, index) => (
            <Text key={index} style={text}>
              {row
                .map((value, column) => [reading.columns[column], value].filter(Boolean).join(' '))
                .join(', ')}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
